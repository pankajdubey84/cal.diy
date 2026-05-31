import dayjs from "@calcom/dayjs";
import type { PrismaClient } from "@calcom/prisma/client";
import { BookingStatus } from "@calcom/prisma/enums";

import type { BookingPatternSummary } from "./types";

const PATTERN_LOOKBACK_DAYS = 90;
const ATTENDEE_LOOKBACK_DAYS = 180;

type AnalyzeParams = {
  eventTypeId: number;
  hostUserId?: number | null;
  attendeeEmail?: string;
};

function getTopValues(counts: Map<number, number>, limit: number): number[] {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value]) => value);
}

function buildHourDistribution(startTimes: Date[]): Map<number, number> {
  const hourCounts = new Map<number, number>();

  for (const startTime of startTimes) {
    const hour = dayjs(startTime).hour();
    hourCounts.set(hour, (hourCounts.get(hour) ?? 0) + 1);
  }

  return hourCounts;
}

function buildDayOfWeekDistribution(startTimes: Date[]): Map<number, number> {
  const dayCounts = new Map<number, number>();

  for (const startTime of startTimes) {
    const day = dayjs(startTime).day();
    dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
  }

  return dayCounts;
}

export class BookingPatternAnalyzer {
  constructor(private readonly prisma: PrismaClient) {}

  async analyze({ eventTypeId, hostUserId, attendeeEmail }: AnalyzeParams): Promise<BookingPatternSummary> {
    const patternSince = dayjs().subtract(PATTERN_LOOKBACK_DAYS, "day").toDate();

    const pastBookings = await this.prisma.booking.findMany({
      where: {
        eventTypeId,
        status: BookingStatus.ACCEPTED,
        startTime: { gte: patternSince },
        ...(hostUserId ? { userId: hostUserId } : {}),
      },
      select: {
        startTime: true,
      },
      orderBy: { startTime: "desc" },
      take: 200,
    });

    const startTimes = pastBookings.map((booking) => booking.startTime);
    const preferredHours = getTopValues(buildHourDistribution(startTimes), 3);
    const preferredDaysOfWeek = getTopValues(buildDayOfWeekDistribution(startTimes), 3);

    let attendeePreferredHours: number[] = [];
    let attendeePastBookingCount = 0;

    if (attendeeEmail) {
      const attendeeSince = dayjs().subtract(ATTENDEE_LOOKBACK_DAYS, "day").toDate();
      const attendeeBookings = await this.prisma.booking.findMany({
        where: {
          eventTypeId,
          status: BookingStatus.ACCEPTED,
          startTime: { gte: attendeeSince },
          attendees: {
            some: {
              email: {
                equals: attendeeEmail,
                mode: "insensitive",
              },
            },
          },
        },
        select: {
          startTime: true,
        },
        orderBy: { startTime: "desc" },
        take: 50,
      });

      attendeePastBookingCount = attendeeBookings.length;
      attendeePreferredHours = getTopValues(
        buildHourDistribution(attendeeBookings.map((booking) => booking.startTime)),
        2
      );
    }

    return {
      totalPastBookings: pastBookings.length,
      preferredHours,
      preferredDaysOfWeek,
      attendeePreferredHours,
      attendeePastBookingCount,
    };
  }
}
