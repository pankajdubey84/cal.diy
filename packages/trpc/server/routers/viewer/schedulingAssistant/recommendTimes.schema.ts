import { timeZoneSchema } from "@calcom/lib/dayjs/timeZone.schema";
import { z } from "zod";

const isValidDateString = (val: string) => !isNaN(Date.parse(val));

export const ZRecommendTimesInputSchema = z
  .object({
    eventTypeId: z.coerce.number().int().optional(),
    eventTypeSlug: z.string().optional(),
    usernameList: z.array(z.string()).min(1).optional(),
    startTime: z.string().refine(isValidDateString, {
      message: "startTime must be a valid date string",
    }),
    endTime: z.string().refine(isValidDateString, {
      message: "endTime must be a valid date string",
    }),
    timeZone: timeZoneSchema.optional(),
    attendeeEmail: z.string().email().optional(),
    duration: z
      .string()
      .optional()
      .transform((val) => val && parseInt(val)),
    isTeamEvent: z.boolean().optional().default(false),
    orgSlug: z.string().nullish(),
    rescheduleUid: z.string().nullish(),
  })
  .refine(
    (data) => !!data.eventTypeId || (!!data.usernameList && !!data.eventTypeSlug),
    "You need either eventTypeId or usernameList/eventTypeSlug"
  )
  .refine(({ startTime, endTime }) => new Date(endTime).getTime() > new Date(startTime).getTime(), {
    message: "endTime must be after startTime",
    path: ["endTime"],
  });

export type TRecommendTimesInputSchema = z.infer<typeof ZRecommendTimesInputSchema>;

export const ZSchedulingRecommendationSchema = z.object({
  time: z.string(),
  score: z.number(),
  reasons: z.array(z.string()),
  rank: z.number(),
});

export const ZRecommendTimesOutputSchema = z.object({
  recommendations: z.array(ZSchedulingRecommendationSchema),
  summary: z.string(),
  usedAi: z.boolean(),
  patterns: z.object({
    totalPastBookings: z.number(),
    preferredHours: z.array(z.number()),
    preferredDaysOfWeek: z.array(z.number()),
    attendeePreferredHours: z.array(z.number()),
    attendeePastBookingCount: z.number(),
  }),
});

export type TRecommendTimesOutputSchema = z.infer<typeof ZRecommendTimesOutputSchema>;
