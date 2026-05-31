import { z } from "zod";

const bookingAuditActionSchema = z.enum([
  "CREATED",
  "CANCELLED",
  "ACCEPTED",
  "REJECTED",
  "PENDING",
  "AWAITING_HOST",
  "RESCHEDULED",
  "ATTENDEE_ADDED",
  "ATTENDEE_REMOVED",
  "REASSIGNMENT",
  "LOCATION_CHANGED",
  "NO_SHOW_UPDATED",
  "RESCHEDULE_REQUESTED",
  "SEAT_BOOKED",
  "SEAT_RESCHEDULED",
]);

export const ZExportOrganizationAuditLogsInputSchema = z.object({
  fromDate: z.string().datetime(),
  toDate: z.string().datetime(),
  actions: z.array(bookingAuditActionSchema).optional(),
  limit: z.number().min(1).max(500).default(100),
  offset: z.number().min(0).default(0),
});

export type TExportOrganizationAuditLogsInputSchema = z.infer<
  typeof ZExportOrganizationAuditLogsInputSchema
>;
