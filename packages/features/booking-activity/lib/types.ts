import type { DisplayField, TranslationWithParams } from "@calcom/features/booking-audit/lib/actions/IAuditActionService";
import type { AuditActorType } from "@calcom/features/booking-audit/lib/repository/IAuditActorRepository";
import type { BookingActivityCategory, BookingActivityStatus } from "@calcom/prisma/enums";

export type TimelineEventCategory = "lifecycle" | "attendee" | "reminder" | "integration";

export type TimelineEventStatus = "success" | "failed" | "pending";

export type TimelineEvent = {
  id: string;
  category: TimelineEventCategory;
  eventType: string;
  status: TimelineEventStatus;
  timestamp: string;
  source?: string;
  actionDisplayTitle: TranslationWithParams;
  displayFields?: DisplayField[] | null;
  displayJson?: Record<string, unknown> | null;
  actor: {
    type: AuditActorType | "SYSTEM";
    displayName: string | null;
    displayEmail: string | null;
    displayAvatar: string | null;
  };
  impersonatedBy?: {
    displayName: string;
    displayEmail: string | null;
    displayAvatar: string | null;
  } | null;
  operationId?: string;
  hasError?: boolean;
};

export type RecordBookingActivityInput = {
  bookingUid: string;
  category: BookingActivityCategory;
  eventType: string;
  status?: BookingActivityStatus;
  timestamp?: Date;
  actorType?: string;
  actorName?: string;
  actorEmail?: string;
  source?: string;
  titleKey: string;
  titleParams?: Record<string, string | number | boolean | null>;
  details?: Record<string, unknown>;
};

export const ATTENDEE_AUDIT_ACTIONS = new Set([
  "ATTENDEE_ADDED",
  "ATTENDEE_REMOVED",
  "SEAT_BOOKED",
  "SEAT_RESCHEDULED",
]);

export const INTEGRATION_REFERENCE_TYPES = new Set([
  "google_calendar",
  "office365_calendar",
  "apple_calendar",
  "caldav_calendar",
  "lark_calendar",
  "ics-feed_calendar",
  "google_meet",
  "zoom",
  "daily_video",
  "jitsi",
  "huddle01",
  "tandem",
  "sylaps_video",
  "campfire_video",
  "riverside_video",
  "webex",
  "msteams",
  "whereby",
  "around",
]);
