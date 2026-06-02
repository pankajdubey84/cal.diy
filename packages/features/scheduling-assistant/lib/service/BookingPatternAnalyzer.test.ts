import { describe, expect, it } from "vitest";

import { getPatternStrength } from "./BookingPatternAnalyzer";
import type { TimePatternHistogram } from "../types";

describe("getPatternStrength", () => {
  it("returns 0 for empty histogram", () => {
    const histogram: TimePatternHistogram = { dayOfWeek: {}, hourOfDay: {}, totalBookings: 0 };
    expect(getPatternStrength(histogram, 1, 10)).toBe(0);
  });

  it("returns higher strength for frequently used day and hour", () => {
    const histogram: TimePatternHistogram = {
      dayOfWeek: { 1: 8, 3: 2 },
      hourOfDay: { 10: 6, 14: 4 },
      totalBookings: 10,
    };

    const strongMatch = getPatternStrength(histogram, 1, 10);
    const weakMatch = getPatternStrength(histogram, 5, 20);

    expect(strongMatch).toBeGreaterThan(weakMatch);
    expect(strongMatch).toBeCloseTo(0.7, 1);
  });

  it("handles missing day or hour entries gracefully", () => {
    const histogram: TimePatternHistogram = {
      dayOfWeek: { 2: 5 },
      hourOfDay: { 9: 5 },
      totalBookings: 5,
    };

    expect(getPatternStrength(histogram, 0, 9)).toBeGreaterThan(0);
    expect(getPatternStrength(histogram, 2, 0)).toBeGreaterThan(0);
  });
});
