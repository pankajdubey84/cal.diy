import { getAvailableSlotsService } from "@calcom/features/di/containers/AvailableSlots";
import { SchedulingAssistantService } from "@calcom/features/scheduling-assistant/lib/SchedulingAssistantService";
import type { PrismaClient } from "@calcom/prisma/client";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";
import type { TRecommendTimesInputSchema } from "./recommendTimes.schema";

type RecommendTimesOptions = {
  ctx: {
    user?: TrpcSessionUser | null;
    prisma: PrismaClient;
  };
  input: TRecommendTimesInputSchema;
};

export const recommendTimesHandler = async ({ ctx, input }: RecommendTimesOptions) => {
  const availableSlotsService = getAvailableSlotsService();

  const schedule = await availableSlotsService.getAvailableSlots({
    ctx: {},
    input: {
      startTime: input.startTime,
      endTime: input.endTime,
      eventTypeId: input.eventTypeId,
      eventTypeSlug: input.eventTypeSlug,
      usernameList: input.usernameList,
      timeZone: input.timeZone,
      duration: input.duration,
      isTeamEvent: input.isTeamEvent,
      orgSlug: input.orgSlug,
      rescheduleUid: input.rescheduleUid,
    },
  });

  const eventTypeId = input.eventTypeId ?? (await resolveEventTypeId(ctx.prisma, input));

  if (!eventTypeId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Could not resolve event type for scheduling recommendations.",
    });
  }

  const eventType = await ctx.prisma.eventType.findUnique({
    where: { id: eventTypeId },
    select: {
      id: true,
      title: true,
      userId: true,
    },
  });

  if (!eventType) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Event type not found.",
    });
  }

  const assistantService = new SchedulingAssistantService(ctx.prisma);

  return assistantService.recommend({
    schedule,
    eventTypeId: eventType.id,
    hostUserId: eventType.userId,
    eventTitle: eventType.title,
    attendeeEmail: input.attendeeEmail,
    timeZone: input.timeZone,
  });
};

async function resolveEventTypeId(
  prisma: PrismaClient,
  input: TRecommendTimesInputSchema
): Promise<number | null> {
  if (input.eventTypeId) {
    return input.eventTypeId;
  }

  if (!input.eventTypeSlug || !input.usernameList?.length) {
    return null;
  }

  const user = await prisma.user.findFirst({
    where: { username: input.usernameList[0] },
    select: { id: true },
  });

  if (!user) {
    return null;
  }

  const eventType = await prisma.eventType.findFirst({
    where: {
      slug: input.eventTypeSlug,
      userId: user.id,
    },
    select: { id: true },
  });

  return eventType?.id ?? null;
}
