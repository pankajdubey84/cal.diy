import dayjs from "@calcom/dayjs";

import type { BookingPatternSummary, ScoredTimeSlot } from "./types";

const MAX_RECOMMENDATIONS = 5;
const BUSINESS_HOUR_START = 9;
const BUSINESS_HOUR_END = 17;

type RecommendParams = {
  availableSlots: string[];
  patterns: BookingPatternSummary;
  timeZone?: string;
};

function formatHourLabel(hour: number): string {
  return dayjs().hour(hour).minute(0).format("h A");
}

function formatDayLabel(day: number): string {
  return dayjs().day(day).format("dddd");
}

export class HeuristicSchedulingRecommender {
  recommend({ availableSlots, patterns, timeZone }: RecommendParams): ScoredTimeSlot[] {
    const uniqueSlots = [...new Set(availableSlots)].filter(Boolean);

    const scored = uniqueSlots.map((time) => {
      const slotTime = timeZone ? dayjs(time).tz(timeZone) : dayjs(time);
      const hour = slotTime.hour();
      const dayOfWeek = slotTime.day();
      const reasons: string[] = [];
      let score = 40;

      if (patterns.preferredHours.includes(hour)) {
        score += 25;
        reasons.push(`Popular meeting time (${formatHourLabel(hour)})`);
      }

      if (patterns.preferredDaysOfWeek.includes(dayOfWeek)) {
        score += 15;
        reasons.push(`Often booked on ${formatDayLabel(dayOfWeek)}s`);
      }

      if (patterns.attendeePreferredHours.includes(hour)) {
        score += 30;
        reasons.push(`Attendee has booked at ${formatHourLabel(hour)} before`);
      }

      if (hour >= BUSINESS_HOUR_START && hour < BUSINESS_HOUR_END) {
        score += 10;
        if (reasons.length === 0) {
          reasons.push("Within typical business hours");
        }
      }

      if (patterns.totalPastBookings === 0 && reasons.length === 0) {
        reasons.push("Available and open on the calendar");
      }

      if (patterns.attendeePastBookingCount > 0 && patterns.attendeePreferredHours.length === 0) {
        score += 5;
        reasons.push("Attendee has booked this event type before");
      }

      return {
        time,
        score,
        reasons: reasons.slice(0, 2),
      };
    });

    return scored.sort((a, b) => b.score - a.score).slice(0, MAX_RECOMMENDATIONS);
  }

  buildSummary(patterns: BookingPatternSummary, recommendationCount: number): string {
    if (recommendationCount === 0) {
      return "No available slots found in the selected range.";
    }

    if (patterns.totalPastBookings === 0) {
      return `Found ${recommendationCount} open times based on availability and business-hour preferences.`;
    }

    const hourLabels = patterns.preferredHours.map(formatHourLabel).join(", ");
    const dayLabels = patterns.preferredDaysOfWeek.map(formatDayLabel).join(", ");

    let summary = `Analyzed ${patterns.totalPastBookings} past bookings.`;

    if (hourLabels) {
      summary += ` Most meetings happen around ${hourLabels}.`;
    }

    if (dayLabels) {
      summary += ` Preferred days: ${dayLabels}.`;
    }

    if (patterns.attendeePastBookingCount > 0) {
      summary += ` This attendee has ${patterns.attendeePastBookingCount} prior booking(s) for this event.`;
    }

    return summary;
  }
}
