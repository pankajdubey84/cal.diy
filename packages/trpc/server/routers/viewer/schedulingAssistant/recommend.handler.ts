import dayjs from "@calcom/dayjs";
import { getAvailableSlotsService } from "@calcom/features/di/containers/AvailableSlots";
import { EventTypeRepository } from "@calcom/features/eventtypes/repositories/eventTypeRepository";
import { SchedulingAssistantService } from "@calcom/features/scheduling-assistant/lib/service/SchedulingAssistantService";
import { flattenAvailableSlots } from "@calcom/features/scheduling-assistant/lib/service/SlotRecommendationEngine";
import prisma from "@calcom/prisma";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";
import type { TRecommendMeetingTimesInputSchema } from "./recommend.schema";

type RecommendMeetingTimesOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TRecommendMeetingTimesInputSchema;
};

export const recommendMeetingTimesHandler = async ({ ctx, input }: RecommendMeetingTimesOptions) => {
  const { user } = ctx;
  const eventTypeRepo = new EventTypeRepository(prisma);

  const eventType = await eventTypeRepo.findByIdWithUserAccess({
    id: input.eventTypeId,
    userId: user.id,
  });

  if (!eventType) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Event type not found" });
  }

  const availableSlotsService = getAvailableSlotsService();
  const schedule = await availableSlotsService.getAvailableSlots({
    ctx: {},
    input: {
      eventTypeId: input.eventTypeId,
      startTime: input.startTime,
      endTime: input.endTime,
      timeZone: input.timeZone,
      isTeamEvent: Boolean(eventType.teamId),
    },
  });

  const flattenedSlots = flattenAvailableSlots(schedule.slots ?? {}, eventType.length);

  const assistantService = new SchedulingAssistantService({ prismaClient: prisma });

  const result = await assistantService.recommend({
    userId: user.id,
    eventTypeId: input.eventTypeId,
    eventTypeTitle: eventType.title,
    attendeeEmails: input.attendeeEmails,
    timeZone: input.timeZone,
    availableSlots: flattenedSlots,
    maxRecommendations: input.maxRecommendations,
    useAI: input.useAI,
  });

  return {
    eventType: {
      id: eventType.id,
      title: eventType.title,
      length: eventType.length,
      slug: eventType.slug,
    },
    totalAvailableSlots: flattenedSlots.length,
    dateRange: {
      startTime: input.startTime,
      endTime: input.endTime,
    },
    recommendations: result.recommendations.map((rec) => ({
      ...rec,
      formattedStart: dayjs(rec.startTime).tz(input.timeZone).format("ddd, MMM D, YYYY h:mm A"),
      formattedEnd: dayjs(rec.endTime).tz(input.timeZone).format("h:mm A"),
    })),
    summary: result.summary,
    patternsUsed: result.patternsUsed,
    aiEnhanced: result.aiEnhanced,
  };
};
