import { describe, expect, it } from "vitest";

import type { SchedulingContext } from "../types";
import { flattenAvailableSlots, rankAvailableSlots } from "./SlotRecommendationEngine";

const emptyContext: SchedulingContext = {
  organizerPatterns: { dayOfWeek: {}, hourOfDay: {}, totalBookings: 0 },
  attendeePatterns: { dayOfWeek: {}, hourOfDay: {}, totalBookings: 0 },
  eventTypePatterns: { dayOfWeek: {}, hourOfDay: {}, totalBookings: 0 },
};

describe("flattenAvailableSlots", () => {
  it("flattens slots grouped by date", () => {
    const result = flattenAvailableSlots(
      {
        "2026-06-03": [{ time: "2026-06-03T10:00:00.000Z" }],
        "2026-06-04": [{ time: "2026-06-04T14:00:00.000Z" }, { time: "2026-06-04T15:00:00.000Z" }],
      },
      30
    );

    expect(result).toHaveLength(3);
    expect(result[0].durationMinutes).toBe(30);
  });
});

describe("rankAvailableSlots", () => {
  it("returns empty array for no slots", () => {
    expect(rankAvailableSlots([], emptyContext, "UTC", 5)).toEqual([]);
  });

  it("ranks slots and respects limit", () => {
    const context: SchedulingContext = {
      ...emptyContext,
      organizerPatterns: {
        dayOfWeek: { 2: 10 },
        hourOfDay: { 10: 10 },
        totalBookings: 10,
      },
    };

    const slots = [
      { time: "2026-06-03T10:00:00.000Z", durationMinutes: 30 },
      { time: "2026-06-03T22:00:00.000Z", durationMinutes: 30 },
      { time: "2026-06-04T10:00:00.000Z", durationMinutes: 30 },
    ];

    const ranked = rankAvailableSlots(slots, context, "UTC", 2);

    expect(ranked).toHaveLength(2);
    expect(ranked[0].score).toBeGreaterThanOrEqual(ranked[1].score);
    expect(ranked[0].reasons.length).toBeGreaterThan(0);
    expect(ranked[0].endTime).toBeTruthy();
  });

  it("assigns default reason when no pattern matches", () => {
    const slots = [{ time: "2026-06-03T22:00:00.000Z", durationMinutes: 30 }];
    const ranked = rankAvailableSlots(slots, emptyContext, "UTC", 1);

    expect(ranked[0].reasons[0]).toContain("Available slot");
  });
});
