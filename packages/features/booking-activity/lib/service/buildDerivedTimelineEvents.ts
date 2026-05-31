import { getAppNameFromSlug } from "@calcom/features/booking-audit/lib/getAppNameFromSlug";
import type { DisplayField } from "@calcom/features/booking-audit/lib/actions/IAuditActionService";
import type { PrismaClient } from "@calcom/prisma/client";
import { ReminderType } from "@calcom/prisma/enums";

import type { BookingActivityRecord } from "../repository/IBookingActivityRepository";
import { INTEGRATION_REFERENCE_TYPES, type TimelineEvent } from "../types";

type BookingReferenceSnapshot = {
  id: number;
  type: string;
  uid: string;
  meetingUrl: string | null;
  meetingId: string | null;
  externalCalendarId: string | null;
  deleted: boolean | null;
};

type PaymentSnapshot = {
  id: number;
  appId: string | null;
  amount: number;
  currency: string;
  success: boolean;
  refunded: boolean;
  externalId: string;
};

type ReminderMailSnapshot = {
  id: number;
  reminderType: ReminderType;
  elapsedMinutes: number;
  createdAt: Date;
};

function formatIntegrationName(type: string): string {
  if (type.endsWith("_calendar")) {
    return type.replace(/_calendar$/, "").replace(/_/g, " ");
  }
  if (type.endsWith("_video")) {
    return type.replace(/_video$/, "").replace(/_/g, " ");
  }
  return type.replace(/_/g, " ");
}

function isVideoIntegration(type: string): boolean {
  return type.includes("video") || ["zoom", "webex", "msteams", "whereby", "around", "google_meet", "jitsi"].includes(type);
}

function buildReferenceEvent({
  reference,
  fallbackTimestamp,
  bookingUid,
}: {
  reference: BookingReferenceSnapshot;
  fallbackTimestamp: Date;
  bookingUid: string;
}): TimelineEvent {
  const integration = formatIntegrationName(reference.type);
  const isVideo = isVideoIntegration(reference.type);

  const displayFields: DisplayField[] = [
    {
      labelKey: "booking_activity.integration_type",
      fieldValue: { type: "rawValue", value: reference.type },
    },
  ];

  if (reference.meetingUrl) {
    displayFields.push({
      labelKey: "booking_activity.meeting_url",
      fieldValue: { type: "rawValue", value: reference.meetingUrl },
    });
  }

  if (reference.externalCalendarId) {
    displayFields.push({
      labelKey: "booking_activity.external_calendar_id",
      fieldValue: { type: "rawValue", value: reference.externalCalendarId },
    });
  }

  displayFields.push({
    labelKey: "booking_activity.external_id",
    fieldValue: { type: "rawValue", value: reference.uid },
  });

  if (reference.deleted) {
    displayFields.push({
      labelKey: "booking_activity.deleted",
      fieldValue: { type: "translationKey", valueKey: "yes" },
    });
  }

  return {
    id: `derived-ref-${reference.id}`,
    category: "integration",
    eventType: isVideo ? "VIDEO_LINK_CREATED" : "CALENDAR_EVENT_CREATED",
    status: reference.deleted ? "failed" : "success",
    timestamp: fallbackTimestamp.toISOString(),
    source: "SYSTEM",
    actionDisplayTitle: {
      key: isVideo
        ? "booking_activity.integration_video_created"
        : "booking_activity.integration_calendar_created",
      params: { integration },
    },
    displayFields,
    displayJson: {
      bookingUid,
      referenceId: reference.id,
      type: reference.type,
      uid: reference.uid,
      meetingUrl: reference.meetingUrl,
      meetingId: reference.meetingId,
      externalCalendarId: reference.externalCalendarId,
      deleted: reference.deleted,
      timestampNote: "approximate",
    },
    actor: {
      type: "SYSTEM",
      displayName: "System",
      displayEmail: null,
      displayAvatar: null,
    },
  };
}

function buildPaymentEvent({
  payment,
  fallbackTimestamp,
  bookingUid,
}: {
  payment: PaymentSnapshot;
  fallbackTimestamp: Date;
  bookingUid: string;
}): TimelineEvent {
  const appName = getAppNameFromSlug({ appSlug: payment.appId });
  const amountFormatted = (payment.amount / 100).toFixed(2);

  const displayFields: DisplayField[] = [
    {
      labelKey: "booking_activity.payment_app",
      fieldValue: { type: "rawValue", value: appName },
    },
    {
      labelKey: "booking_activity.payment_amount",
      fieldValue: { type: "rawValue", value: `${amountFormatted} ${payment.currency.toUpperCase()}` },
    },
    {
      labelKey: "booking_activity.external_id",
      fieldValue: { type: "rawValue", value: payment.externalId },
    },
  ];

  if (payment.refunded) {
    displayFields.push({
      labelKey: "booking_activity.refunded",
      fieldValue: { type: "translationKey", valueKey: "yes" },
    });
  }

  return {
    id: `derived-payment-${payment.id}`,
    category: "integration",
    eventType: payment.success ? "PAYMENT_COMPLETED" : "PAYMENT_FAILED",
    status: payment.success ? "success" : "failed",
    timestamp: fallbackTimestamp.toISOString(),
    source: "WEBHOOK",
    actionDisplayTitle: {
      key: payment.success
        ? "booking_activity.integration_payment_completed"
        : "booking_activity.integration_payment_failed",
      params: {
        app: appName,
        amount: amountFormatted,
        currency: payment.currency.toUpperCase(),
      },
    },
    displayFields,
    displayJson: {
      bookingUid,
      paymentId: payment.id,
      appId: payment.appId,
      amount: payment.amount,
      currency: payment.currency,
      success: payment.success,
      refunded: payment.refunded,
      externalId: payment.externalId,
      timestampNote: "approximate",
    },
    actor: {
      type: "APP",
      displayName: appName,
      displayEmail: null,
      displayAvatar: null,
    },
  };
}

function buildReminderEvent(reminder: ReminderMailSnapshot): TimelineEvent | null {
  if (reminder.reminderType !== ReminderType.PENDING_BOOKING_CONFIRMATION) {
    return null;
  }

  const hours = Math.round(reminder.elapsedMinutes / 60);

  return {
    id: `derived-reminder-${reminder.id}`,
    category: "reminder",
    eventType: "PENDING_CONFIRMATION_REMINDER",
    status: "success",
    timestamp: reminder.createdAt.toISOString(),
    source: "SYSTEM",
    actionDisplayTitle: {
      key: "booking_activity.reminder_pending_confirmation",
      params: { hours },
    },
    displayFields: [
      {
        labelKey: "booking_activity.recipient",
        fieldValue: { type: "translationKey", valueKey: "organizer" },
      },
      {
        labelKey: "booking_activity.reminder_type",
        fieldValue: { type: "translationKey", valueKey: "booking_activity.pending_confirmation" },
      },
    ],
    displayJson: {
      reminderId: reminder.id,
      reminderType: reminder.reminderType,
      elapsedMinutes: reminder.elapsedMinutes,
    },
    actor: {
      type: "SYSTEM",
      displayName: "System",
      displayEmail: null,
      displayAvatar: null,
    },
  };
}

function buildActivityRecordEvent(record: BookingActivityRecord): TimelineEvent {
  const titleParams =
    record.titleParams && typeof record.titleParams === "object" && !Array.isArray(record.titleParams)
      ? (record.titleParams as Record<string, string | number>)
      : undefined;

  const details =
    record.details && typeof record.details === "object" && !Array.isArray(record.details)
      ? (record.details as Record<string, unknown>)
      : null;

  const displayFields: DisplayField[] = [];

  if (details) {
    if (typeof details.recipient === "string") {
      displayFields.push({
        labelKey: "booking_activity.recipient",
        fieldValue: { type: "rawValue", value: details.recipient },
      });
    }
    if (typeof details.integration === "string") {
      displayFields.push({
        labelKey: "booking_activity.integration_type",
        fieldValue: { type: "rawValue", value: details.integration },
      });
    }
    if (typeof details.webhookUrl === "string") {
      displayFields.push({
        labelKey: "booking_activity.webhook_url",
        fieldValue: { type: "rawValue", value: details.webhookUrl },
      });
    }
    if (typeof details.httpStatus === "number") {
      displayFields.push({
        labelKey: "booking_activity.http_status",
        fieldValue: { type: "rawValue", value: String(details.httpStatus) },
      });
    }
    if (typeof details.errorMessage === "string") {
      displayFields.push({
        labelKey: "booking_activity.error_message",
        fieldValue: { type: "rawValue", value: details.errorMessage },
      });
    }
    if (typeof details.trigger === "string") {
      displayFields.push({
        labelKey: "booking_activity.trigger",
        fieldValue: { type: "rawValue", value: details.trigger },
      });
    }
  }

  const statusMap = {
    SUCCESS: "success",
    FAILED: "failed",
    PENDING: "pending",
  } as const;

  const categoryMap = {
    LIFECYCLE: "lifecycle",
    ATTENDEE: "attendee",
    REMINDER: "reminder",
    INTEGRATION: "integration",
  } as const;

  return {
    id: record.id,
    category: categoryMap[record.category],
    eventType: record.eventType,
    status: statusMap[record.status],
    timestamp: record.timestamp.toISOString(),
    source: record.source ?? undefined,
    actionDisplayTitle: {
      key: record.titleKey,
      params: titleParams,
    },
    displayFields: displayFields.length > 0 ? displayFields : null,
    displayJson: details,
    actor: {
      type: (record.actorType as TimelineEvent["actor"]["type"]) ?? "SYSTEM",
      displayName: record.actorName ?? "System",
      displayEmail: record.actorEmail,
      displayAvatar: null,
    },
  };
}

export async function buildDerivedTimelineEvents({
  prisma,
  bookingUid,
  bookingId,
  bookingCreatedAt,
  existingEventIds,
}: {
  prisma: PrismaClient;
  bookingUid: string;
  bookingId: number;
  bookingCreatedAt: Date;
  existingEventIds: Set<string>;
}): Promise<TimelineEvent[]> {
  const [references, payments, reminders, activityRecords] = await Promise.all([
    prisma.bookingReference.findMany({
      where: { bookingId },
      select: {
        id: true,
        type: true,
        uid: true,
        meetingUrl: true,
        meetingId: true,
        externalCalendarId: true,
        deleted: true,
      },
    }),
    prisma.payment.findMany({
      where: { bookingId },
      select: {
        id: true,
        appId: true,
        amount: true,
        currency: true,
        success: true,
        refunded: true,
        externalId: true,
      },
    }),
    prisma.reminderMail.findMany({
      where: { referenceId: bookingId },
      select: {
        id: true,
        reminderType: true,
        elapsedMinutes: true,
        createdAt: true,
      },
    }),
    prisma.bookingActivity.findMany({
      where: { bookingUid },
      orderBy: { timestamp: "desc" },
    }),
  ]);

  const events: TimelineEvent[] = [];

  for (const record of activityRecords) {
    events.push(buildActivityRecordEvent(record));
  }

  for (const reminder of reminders) {
    const event = buildReminderEvent(reminder);
    if (event && !existingEventIds.has(event.id) && !events.some((e) => e.id === event.id)) {
      events.push(event);
    }
  }

  for (const reference of references) {
    if (!INTEGRATION_REFERENCE_TYPES.has(reference.type) && !reference.type.includes("_")) {
      continue;
    }
    const event = buildReferenceEvent({
      reference,
      fallbackTimestamp: bookingCreatedAt,
      bookingUid,
    });
    if (!existingEventIds.has(event.id) && !events.some((e) => e.id === event.id)) {
      events.push(event);
    }
  }

  for (const payment of payments) {
    const event = buildPaymentEvent({
      payment,
      fallbackTimestamp: bookingCreatedAt,
      bookingUid,
    });
    if (!existingEventIds.has(event.id) && !events.some((e) => e.id === event.id)) {
      events.push(event);
    }
  }

  return events;
}
