import { recordBookingActivity } from "./BookingActivityRecorder";

export async function recordConfirmationNotificationSent(bookingUid: string) {
  await recordBookingActivity({
    bookingUid,
    category: "REMINDER",
    eventType: "CONFIRMATION_NOTIFICATION_SENT",
    source: "SYSTEM",
    titleKey: "booking_activity.notification_confirmation_sent",
    details: { notificationType: "confirmation" },
  });
}

export async function recordRescheduleNotificationSent(bookingUid: string) {
  await recordBookingActivity({
    bookingUid,
    category: "REMINDER",
    eventType: "RESCHEDULE_NOTIFICATION_SENT",
    source: "SYSTEM",
    titleKey: "booking_activity.notification_reschedule_sent",
    details: { notificationType: "reschedule" },
  });
}

export async function recordRequestNotificationSent(bookingUid: string) {
  await recordBookingActivity({
    bookingUid,
    category: "REMINDER",
    eventType: "REQUEST_NOTIFICATION_SENT",
    source: "SYSTEM",
    titleKey: "booking_activity.notification_request_sent",
    details: { notificationType: "request" },
  });
}

export async function recordAddGuestNotificationSent(bookingUid: string, guests: string[]) {
  await recordBookingActivity({
    bookingUid,
    category: "REMINDER",
    eventType: "ADD_GUEST_NOTIFICATION_SENT",
    source: "SYSTEM",
    titleKey: "booking_activity.notification_add_guest_sent",
    details: { notificationType: "add_guest", guests },
  });
}

export async function recordPendingConfirmationReminderSent({
  bookingUid,
  elapsedMinutes,
}: {
  bookingUid: string;
  elapsedMinutes: number;
}) {
  const hours = Math.round(elapsedMinutes / 60);
  await recordBookingActivity({
    bookingUid,
    category: "REMINDER",
    eventType: "PENDING_CONFIRMATION_REMINDER",
    source: "SYSTEM",
    titleKey: "booking_activity.reminder_pending_confirmation",
    titleParams: { hours },
    details: {
      recipient: "organizer",
      reminderType: "PENDING_BOOKING_CONFIRMATION",
      elapsedMinutes,
    },
  });
}

export async function recordWebhookActivity({
  bookingUid,
  trigger,
  webhookUrl,
  webhookId,
  success,
  httpStatus,
  errorMessage,
  scheduled,
}: {
  bookingUid: string;
  trigger: string;
  webhookUrl: string;
  webhookId: string;
  success: boolean;
  httpStatus?: number;
  errorMessage?: string;
  scheduled?: boolean;
}) {
  await recordBookingActivity({
    bookingUid,
    category: "INTEGRATION",
    eventType: scheduled ? "WEBHOOK_SCHEDULED" : success ? "WEBHOOK_DELIVERED" : "WEBHOOK_FAILED",
    status: scheduled ? "PENDING" : success ? "SUCCESS" : "FAILED",
    source: "SYSTEM",
    titleKey: scheduled
      ? "booking_activity.integration_webhook_scheduled"
      : success
        ? "booking_activity.integration_webhook_delivered"
        : "booking_activity.integration_webhook_failed",
    titleParams: { trigger, url: webhookUrl },
    details: {
      trigger,
      webhookUrl,
      webhookId,
      httpStatus,
      errorMessage,
    },
  });
}

export async function recordCalendarIntegrationActivity({
  bookingUid,
  integrationType,
  success,
  externalId,
  meetingUrl,
  errorMessage,
}: {
  bookingUid: string;
  integrationType: string;
  success: boolean;
  externalId?: string;
  meetingUrl?: string;
  errorMessage?: string;
}) {
  const isVideo =
    integrationType.includes("video") ||
    ["zoom", "webex", "msteams", "whereby", "around", "google_meet", "jitsi"].includes(integrationType);

  await recordBookingActivity({
    bookingUid,
    category: "INTEGRATION",
    eventType: isVideo ? "VIDEO_LINK_CREATED" : "CALENDAR_EVENT_CREATED",
    status: success ? "SUCCESS" : "FAILED",
    source: "SYSTEM",
    titleKey: isVideo
      ? "booking_activity.integration_video_created"
      : "booking_activity.integration_calendar_created",
    titleParams: { integration: integrationType.replace(/_/g, " ") },
    details: {
      integration: integrationType,
      externalId,
      meetingUrl,
      errorMessage,
    },
  });
}
