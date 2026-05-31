import type { PrismaClient } from "@calcom/prisma/client";

import {
  getOrganizationBookingWhere,
  getOrganizationEventTypeWhere,
  getOrganizationMembershipWhere,
} from "./organizationScope";

const DEFAULT_LIMIT_PER_CATEGORY = 5;
const MIN_QUERY_LENGTH = 2;

export type OrganizationGlobalSearchBookingResult = {
  type: "booking";
  uid: string;
  title: string;
  startTime: string;
  attendeeSummary: string | null;
};

export type OrganizationGlobalSearchAttendeeResult = {
  type: "attendee";
  id: number;
  name: string;
  email: string;
  bookingUid: string;
  bookingTitle: string | null;
};

export type OrganizationGlobalSearchEventTypeResult = {
  type: "eventType";
  id: number;
  title: string;
  slug: string;
  teamName: string | null;
};

export type OrganizationGlobalSearchUserResult = {
  type: "user";
  id: number;
  name: string | null;
  email: string;
  username: string | null;
};

export type OrganizationGlobalSearchResults = {
  bookings: OrganizationGlobalSearchBookingResult[];
  attendees: OrganizationGlobalSearchAttendeeResult[];
  eventTypes: OrganizationGlobalSearchEventTypeResult[];
  users: OrganizationGlobalSearchUserResult[];
};

type SearchParams = {
  organizationId: number;
  query: string;
  limitPerCategory?: number;
};

function buildTextFilter(query: string) {
  const trimmed = query.trim();
  return {
    contains: trimmed,
    mode: "insensitive" as const,
  };
}

export class OrganizationGlobalSearchService {
  constructor(private readonly prisma: PrismaClient) {}

  async search({
    organizationId,
    query,
    limitPerCategory = DEFAULT_LIMIT_PER_CATEGORY,
  }: SearchParams): Promise<OrganizationGlobalSearchResults> {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < MIN_QUERY_LENGTH) {
      return { bookings: [], attendees: [], eventTypes: [], users: [] };
    }

    const textFilter = buildTextFilter(trimmedQuery);
    const organizationBookingWhere = getOrganizationBookingWhere(organizationId);
    const organizationEventTypeWhere = getOrganizationEventTypeWhere(organizationId);
    const organizationMembershipWhere = getOrganizationMembershipWhere(organizationId);

    const [bookings, attendees, eventTypes, memberships] = await Promise.all([
      this.prisma.booking.findMany({
        where: {
          AND: [
            organizationBookingWhere,
            {
              OR: [
                { title: textFilter },
                { uid: textFilter },
                {
                  attendees: {
                    some: {
                      OR: [{ name: textFilter }, { email: textFilter }],
                    },
                  },
                },
              ],
            },
          ],
        },
        select: {
          uid: true,
          title: true,
          startTime: true,
          attendees: {
            select: { name: true },
            take: 3,
          },
        },
        orderBy: { startTime: "desc" },
        take: limitPerCategory,
      }),
      this.prisma.attendee.findMany({
        where: {
          AND: [
            {
              OR: [{ name: textFilter }, { email: textFilter }],
            },
            {
              booking: organizationBookingWhere,
            },
          ],
        },
        select: {
          id: true,
          name: true,
          email: true,
          booking: {
            select: {
              uid: true,
              title: true,
            },
          },
        },
        orderBy: { id: "desc" },
        take: limitPerCategory,
      }),
      this.prisma.eventType.findMany({
        where: {
          AND: [
            organizationEventTypeWhere,
            {
              OR: [{ title: textFilter }, { slug: textFilter }],
            },
          ],
        },
        select: {
          id: true,
          title: true,
          slug: true,
          team: {
            select: { name: true },
          },
        },
        orderBy: { title: "asc" },
        take: limitPerCategory,
      }),
      this.prisma.membership.findMany({
        where: {
          AND: [
            organizationMembershipWhere,
            {
              user: {
                OR: [{ name: textFilter }, { email: textFilter }, { username: textFilter }],
              },
            },
          ],
        },
        select: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              username: true,
            },
          },
        },
        orderBy: { userId: "asc" },
        distinct: ["userId"],
        take: limitPerCategory,
      }),
    ]);

    return {
      bookings: bookings.map((booking) => ({
        type: "booking" as const,
        uid: booking.uid,
        title: booking.title,
        startTime: booking.startTime.toISOString(),
        attendeeSummary:
          booking.attendees.length > 0
            ? booking.attendees.map((attendee) => attendee.name).filter(Boolean).join(", ")
            : null,
      })),
      attendees: attendees.map((attendee) => ({
        type: "attendee" as const,
        id: attendee.id,
        name: attendee.name,
        email: attendee.email,
        bookingUid: attendee.booking.uid,
        bookingTitle: attendee.booking.title,
      })),
      eventTypes: eventTypes.map((eventType) => ({
        type: "eventType" as const,
        id: eventType.id,
        title: eventType.title,
        slug: eventType.slug,
        teamName: eventType.team?.name ?? null,
      })),
      users: memberships.map((membership) => ({
        type: "user" as const,
        id: membership.user.id,
        name: membership.user.name,
        email: membership.user.email,
        username: membership.user.username,
      })),
    };
  }
}
