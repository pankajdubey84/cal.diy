import dayjs from "@calcom/dayjs";
import { getAvailableSlotsService } from "@calcom/features/di/containers/AvailableSlots";
import { EventTypeRepository } from "@calcom/features/eventtypes/repositories/eventTypeRepository";
import {
  DEFAULT_RECOMMENDATION_COUNT,
  MAX_ATTENDEE_EMAILS,
  MAX_DATE_RANGE_DAYS,
  MAX_RECOMMENDATION_COUNT,
  MIN_RECOMMENDATION_COUNT,
} from "@calcom/features/scheduling-assistant/lib/constants";
import { SchedulingAssistantService } from "@calcom/features/scheduling-assistant/lib/service/SchedulingAssistantService";
import { flattenAvailableSlots } from "@calcom/features/scheduling-assistant/lib/service/SlotRecommendationEngine";
import { timeZoneSchema } from "@calcom/lib/dayjs/timeZone.schema";
import prisma from "@calcom/prisma";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

export const ZRecommendMeetingTimesInputSchema = z
  .object({
    eventTypeId: z.number().int().positive(),
    attendeeEmails: z
      .array(z.string().email().max(255))
      .max(MAX_ATTENDEE_EMAILS)
      .default([]),
    timeZone: timeZoneSchema,
    startTime: z.string().datetime({ offset: true }),
    endTime: z.string().datetime({ offset: true }),
    maxRecommendations: z
      .number()
      .int()
      .min(MIN_RECOMMENDATION_COUNT)
      .max(MAX_RECOMMENDATION_COUNT)
      .default(DEFAULT_RECOMMENDATION_COUNT),
    useAI: z.boolean().default(true),
  })
  .strict()
  .refine(
    (data) => dayjs(data.endTime).isAfter(dayjs(data.startTime)),
    { message: "endTime must be after startTime", path: ["endTime"] }
  )
  .refine(
    (data) => dayjs(data.endTime).diff(dayjs(data.startTime), "day") <= MAX_DATE_RANGE_DAYS,
    { message: `Date range cannot exceed ${MAX_DATE_RANGE_DAYS} days`, path: ["endTime"] }
  );

export type TRecommendMeetingTimesInputSchema = z.infer<typeof ZRecommendMeetingTimesInputSchema>;
