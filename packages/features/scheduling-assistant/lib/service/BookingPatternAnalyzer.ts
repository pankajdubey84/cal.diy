import dayjs from "@calcom/dayjs";
import type { PrismaClient } from "@calcom/prisma/client";

import { DEFAULT_LOOKBACK_DAYS, MAX_BOOKING_HISTORY_RECORDS } from "../constants";
import type { TimePatternHistogram } from "../types";

type BookingTimeRecord = {
  startTime: Date;
};

type AnalyzePatternsParams = {
  userId: number;
  eventTypeId: number;
  attendeeEmails: string[];
};

interface BookingPatternAnalyzerDeps {
  prismaClient: PrismaClient;
}

function createEmptyHistogram(): TimePatternHistogram {
  return { dayOfWeek: {}, hourOfDay: {}, totalBookings: 0 };
}

function buildHistogramFromBookings(bookings: BookingTimeRecord[]): TimePatternHistogram {
  const histogram = createEmptyHistogram();

  for (const booking of bookings) {
    const start = dayjs(booking.startTime);
    const day = start.day();
    const hour = start.hour();

    histogram.dayOfWeek[day] = (histogram.dayOfWeek[day] ?? 0) + 1;
    histogram.hourOfDay[hour] = (histogram.hourOfDay[hour] ?? 0) + 1;
    histogram.totalBookings += 1;
  }

  return histogram;
}

export class BookingPatternAnalyzer {
  private readonly prismaClient: PrismaClient;

  constructor(deps: BookingPatternAnalyzerDeps) {
    this.prismaClient = deps.prismaClient;
  }

  async analyzePatterns(params: AnalyzePatternsParams): Promise<{
    organizerPatterns: TimePatternHistogram;
    attendeePatterns: TimePatternHistogram;
    eventTypePatterns: TimePatternHistogram;
  }> {
    const lookbackStart = dayjs().subtract(DEFAULT_LOOKBACK_DAYS, "day").toDate();
    const normalizedEmails = params.attendeeEmails.map((email) => email.toLowerCase().trim());

    const [organizerBookings, attendeeBookings, eventTypeBookings] = await Promise.all([
      this.fetchOrganizerBookings(params.userId, lookbackStart),
      normalizedEmails.length > 0
        ? this.fetchAttendeeBookings(normalizedEmails, lookbackStart)
        : Promise.resolve([]),
      this.fetchEventTypeBookings(params.userId, params.eventTypeId, lookbackStart),
    ]);

    return {
      organizerPatterns: buildHistogramFromBookings(organizerBookings),
      attendeePatterns: buildHistogramFromBookings(attendeeBookings),
      eventTypePatterns: buildHistogramFromBookings(eventTypeBookings),
    };
  }

  private async fetchOrganizerBookings(userId: number, since: Date): Promise<BookingTimeRecord[]> {
    return this.prismaClient.booking.findMany({
      where: {
        userId,
        startTime: { gte: since },
        status: { in: ["ACCEPTED", "PENDING"] },
      },
      select: { startTime: true },
      orderBy: { startTime: "desc" },
      take: MAX_BOOKING_HISTORY_RECORDS,
    });
  }

  private async fetchAttendeeBookings(emails: string[], since: Date): Promise<BookingTimeRecord[]> {
    return this.prismaClient.booking.findMany({
      where: {
        startTime: { gte: since },
        status: { in: ["ACCEPTED", "PENDING"] },
        attendees: {
          some: {
            email: { in: emails, mode: "insensitive" },
          },
        },
      },
      select: { startTime: true },
      orderBy: { startTime: "desc" },
      take: MAX_BOOKING_HISTORY_RECORDS,
    });
  }

  private async fetchEventTypeBookings(
    userId: number,
    eventTypeId: number,
    since: Date
  ): Promise<BookingTimeRecord[]> {
    return this.prismaClient.booking.findMany({
      where: {
        userId,
        eventTypeId,
        startTime: { gte: since },
        status: { in: ["ACCEPTED", "PENDING"] },
      },
      select: { startTime: true },
      orderBy: { startTime: "desc" },
      take: MAX_BOOKING_HISTORY_RECORDS,
    });
  }
}

export function getPatternStrength(histogram: TimePatternHistogram, day: number, hour: number): number {
  if (histogram.totalBookings === 0) return 0;

  const dayCount = histogram.dayOfWeek[day] ?? 0;
  const hourCount = histogram.hourOfDay[hour] ?? 0;

  const dayStrength = dayCount / histogram.totalBookings;
  const hourStrength = hourCount / histogram.totalBookings;

  return (dayStrength + hourStrength) / 2;
}
