import dayjs from "@calcom/dayjs";

import { SCORE_WEIGHTS } from "../constants";
import { getPatternStrength } from "./BookingPatternAnalyzer";
import type { AvailableSlotInput, SchedulingContext, ScoredTimeSlot } from "../types";

type ScoreSlotParams = {
  slot: AvailableSlotInput;
  context: SchedulingContext;
  timeZone: string;
};

function buildReasons(
  slotLocal: dayjs.Dayjs,
  context: SchedulingContext,
  scoreBreakdown: {
    attendeeDay: number;
    attendeeHour: number;
    organizerDay: number;
    organizerHour: number;
    eventType: number;
    midDay: number;
  }
): string[] {
  const reasons: string[] = [];
  const day = slotLocal.day();
  const hour = slotLocal.hour();
  const dayName = slotLocal.format("dddd");

  if (scoreBreakdown.attendeeDay > 0 || scoreBreakdown.attendeeHour > 0) {
    reasons.push(`Attendees often meet on ${dayName}s around ${slotLocal.format("h:mm A")}`);
  }

  if (scoreBreakdown.organizerDay > 0 || scoreBreakdown.organizerHour > 0) {
    reasons.push(`You typically schedule meetings on ${dayName}s at this time`);
  }

  if (scoreBreakdown.eventType > 0) {
    reasons.push("Matches your historical booking pattern for this event type");
  }

  if (scoreBreakdown.midDay > 0 && reasons.length === 0) {
    reasons.push("Falls within a commonly preferred mid-day window");
  }

  if (reasons.length === 0) {
    reasons.push(`Available slot on ${dayName} at ${slotLocal.format("h:mm A")}`);
  }

  return reasons;
}

function scoreSingleSlot({ slot, context, timeZone }: ScoreSlotParams): ScoredTimeSlot {
  const slotStart = dayjs(slot.time);
  const slotLocal = slotStart.tz(timeZone);
  const day = slotLocal.day();
  const hour = slotLocal.hour();

  const attendeeStrength = getPatternStrength(context.attendeePatterns, day, hour);
  const organizerStrength = getPatternStrength(context.organizerPatterns, day, hour);
  const eventTypeStrength = getPatternStrength(context.eventTypePatterns, day, hour);

  const scoreBreakdown = {
    attendeeDay: attendeeStrength * SCORE_WEIGHTS.attendeeDayMatch,
    attendeeHour: attendeeStrength * SCORE_WEIGHTS.attendeeHourMatch,
    organizerDay: organizerStrength * SCORE_WEIGHTS.organizerDayMatch,
    organizerHour: organizerStrength * SCORE_WEIGHTS.organizerHourMatch,
    eventType: eventTypeStrength * SCORE_WEIGHTS.eventTypePatternMatch,
    midDay: hour >= 9 && hour <= 16 ? SCORE_WEIGHTS.midDayPreference : 0,
  };

  const score = Object.values(scoreBreakdown).reduce((sum, value) => sum + value, 0);

  return {
    startTime: slotStart.toISOString(),
    endTime: slotStart.add(slot.durationMinutes, "minute").toISOString(),
    score: Math.round(score * 100) / 100,
    reasons: buildReasons(slotLocal, context, scoreBreakdown),
  };
}

export function rankAvailableSlots(
  availableSlots: AvailableSlotInput[],
  context: SchedulingContext,
  timeZone: string,
  limit: number
): ScoredTimeSlot[] {
  return availableSlots
    .map((slot) => scoreSingleSlot({ slot, context, timeZone }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function flattenAvailableSlots(
  slotsByDate: Record<string, { time: string }[]>,
  durationMinutes: number
): AvailableSlotInput[] {
  const flattened: AvailableSlotInput[] = [];

  for (const daySlots of Object.values(slotsByDate)) {
    for (const slot of daySlots) {
      flattened.push({ time: slot.time, durationMinutes });
    }
  }

  return flattened;
}
