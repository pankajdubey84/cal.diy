import { getBookingActivityRepository } from "../../di/BookingActivityRepository.container";
import type { RecordBookingActivityInput } from "../types";

/**
 * Fire-and-forget activity recorder for booking timeline events.
 * Failures are logged but never block the calling operation.
 */
export async function recordBookingActivity(input: RecordBookingActivityInput): Promise<void> {
  try {
    const repository = getBookingActivityRepository();
    await repository.create({
      bookingUid: input.bookingUid,
      category: input.category,
      eventType: input.eventType,
      status: input.status ?? "SUCCESS",
      timestamp: input.timestamp ?? new Date(),
      actorType: input.actorType ?? null,
      actorName: input.actorName ?? null,
      actorEmail: input.actorEmail ?? null,
      source: input.source ?? null,
      titleKey: input.titleKey,
      titleParams: input.titleParams ?? null,
      details: input.details ?? null,
    });
  } catch (error) {
    console.error(
      `[BookingActivityRecorder] Failed to record ${input.eventType} for booking ${input.bookingUid}:`,
      error instanceof Error ? error.message : error
    );
  }
}
