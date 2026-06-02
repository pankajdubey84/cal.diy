import dayjs from "@calcom/dayjs";
import type { PrismaClient } from "@calcom/prisma/client";

export const MIN_SEARCH_QUERY_LENGTH = 2;
export const MAX_SEARCH_QUERY_LENGTH = 100;
export const DEFAULT_RESULTS_PER_CATEGORY = 5;
export const MAX_RESULTS_PER_CATEGORY = 10;

export type GlobalSearchResultType = "booking" | "attendee" | "eventType" | "user";

export type OrganizationGlobalSearchResult = {
  id: string;
  type: GlobalSearchResultType;
  title: string;
  subtitle?: string;
  href: string;
  section: string;
};

type OrganizationGlobalSearchParams = {
  organizationId: number;
  query: string;
  limitPerCategory?: number;
};

interface OrganizationGlobalSearchServiceDeps {
  prismaClient: PrismaClient;
}

export class OrganizationGlobalSearchService {
  private readonly prismaClient: PrismaClient;

  constructor(deps: OrganizationGlobalSearchServiceDeps) {
    this.prismaClient = deps.prismaClient;
  }

  normalizeQuery(query: string): string {
    return query.trim();
  }

  validateQuery(query: string): void {
    const normalizedQuery = this.normalizeQuery(query);

    if (normalizedQuery.length < MIN_SEARCH_QUERY_LENGTH) {
      throw new Error("QUERY_TOO_SHORT");
    }

    if (normalizedQuery.length > MAX_SEARCH_QUERY_LENGTH) {
      throw new Error("QUERY_TOO_LONG");
    }
  }

  clampLimitPerCategory(limitPerCategory?: number): number {
    if (!limitPerCategory || limitPerCategory <= 0) {
      return DEFAULT_RESULTS_PER_CATEGORY;
    }

    return Math.min(limitPerCategory, MAX_RESULTS_PER_CATEGORY);
  }

  async getOrganizationTeamIds(organizationId: number): Promise<number[]> {
    const childTeams = await this.prismaClient.team.findMany({
      where: { parentId: organizationId },
      select: { id: true },
    });

    return [organizationId, ...childTeams.map((team) => team.id)];
  }

  async search(params: OrganizationGlobalSearchParams): Promise<OrganizationGlobalSearchResult[]> {
    this.validateQuery(params.query);

    const normalizedQuery = this.normalizeQuery(params.query);
    const limit = this.clampLimitPerCategory(params.limitPerCategory);
    const organizationTeamIds = await this.getOrganizationTeamIds(params.organizationId);
    const bookingScopeFilter = this.buildBookingScopeFilter(organizationTeamIds);

    const [bookings, attendees, eventTypes, users] = await Promise.all([
      this.searchBookings(normalizedQuery, bookingScopeFilter, limit),
      this.searchAttendees(normalizedQuery, bookingScopeFilter, limit),
      this.searchEventTypes(normalizedQuery, organizationTeamIds, limit),
      this.searchUsers(normalizedQuery, organizationTeamIds, limit),
    ]);

    return [...bookings, ...attendees, ...eventTypes, ...users];
  }

  private buildBookingScopeFilter(organizationTeamIds: number[]) {
    return {
      OR: [
        { eventType: { teamId: { in: organizationTeamIds } } },
        {
          user: {
            teams: {
              some: {
                teamId: { in: organizationTeamIds },
                accepted: true,
              },
            },
          },
        },
      ],
    };
  }

  private async searchBookings(
    query: string,
    bookingScopeFilter: ReturnType<OrganizationGlobalSearchService["buildBookingScopeFilter"]>,
    limit: number
  ): Promise<OrganizationGlobalSearchResult[]> {
    const bookings = await this.prismaClient.booking.findMany({
      where: {
        AND: [
          bookingScopeFilter,
          {
            OR: [
              { uid: { contains: query, mode: "insensitive" } },
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          },
        ],
      },
      select: {
        uid: true,
        title: true,
        startTime: true,
      },
      orderBy: { startTime: "desc" },
      take: limit,
    });

    return bookings.map((booking) => ({
      id: `org-search-booking-${booking.uid}`,
      type: "booking" as const,
      title: booking.title,
      subtitle: dayjs(booking.startTime).format("MMM D, YYYY h:mm A"),
      href: `/booking/${booking.uid}`,
      section: "bookings",
    }));
  }

  private async searchAttendees(
    query: string,
    bookingScopeFilter: ReturnType<OrganizationGlobalSearchService["buildBookingScopeFilter"]>,
    limit: number
  ): Promise<OrganizationGlobalSearchResult[]> {
    const attendees = await this.prismaClient.attendee.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
        ],
        booking: bookingScopeFilter,
      },
      select: {
        id: true,
        name: true,
        email: true,
        booking: {
          select: {
            uid: true,
            title: true,
            startTime: true,
          },
        },
      },
      take: limit,
    });

    return attendees
      .filter((attendee) => attendee.booking)
      .map((attendee) => ({
        id: `org-search-attendee-${attendee.id}`,
        type: "attendee" as const,
        title: attendee.name,
        subtitle: `${attendee.email} · ${attendee.booking?.title ?? ""}`,
        href: `/booking/${attendee.booking?.uid}`,
        section: "org_global_search_attendees",
      }));
  }

  private async searchEventTypes(
    query: string,
    organizationTeamIds: number[],
    limit: number
  ): Promise<OrganizationGlobalSearchResult[]> {
    const eventTypes = await this.prismaClient.eventType.findMany({
      where: {
        OR: [
          { teamId: { in: organizationTeamIds } },
          {
            user: {
              teams: {
                some: {
                  teamId: { in: organizationTeamIds },
                  accepted: true,
                },
              },
            },
          },
        ],
        title: { contains: query, mode: "insensitive" },
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
      orderBy: { title: "asc" },
      take: limit,
    });

    return eventTypes.map((eventType) => ({
      id: `org-search-event-type-${eventType.id}`,
      type: "eventType" as const,
      title: eventType.title,
      subtitle: eventType.slug,
      href: `/event-types/${eventType.id}`,
      section: "event_types_page_title",
    }));
  }

  private async searchUsers(
    query: string,
    organizationTeamIds: number[],
    limit: number
  ): Promise<OrganizationGlobalSearchResult[]> {
    const users = await this.prismaClient.user.findMany({
      where: {
        teams: {
          some: {
            teamId: { in: organizationTeamIds },
            accepted: true,
          },
        },
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          { username: { contains: query, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
      },
      orderBy: { name: "asc" },
      take: limit,
    });

    return users.map((member) => ({
      id: `org-search-user-${member.id}`,
      type: "user" as const,
      title: member.name ?? member.username ?? member.email,
      subtitle: member.email,
      href: member.username ? `/${member.username}` : "/bookings/upcoming",
      section: "org_global_search_members",
    }));
  }
}
