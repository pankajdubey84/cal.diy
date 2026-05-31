import type { Prisma } from "@calcom/prisma/client";

export function getOrganizationTeamWhere(organizationId: number): Prisma.TeamWhereInput {
  return {
    OR: [{ id: organizationId }, { parentId: organizationId }],
  };
}

export function getOrganizationBookingWhere(organizationId: number): Prisma.BookingWhereInput {
  const teamWhere = getOrganizationTeamWhere(organizationId);

  return {
    OR: [
      {
        user: {
          profiles: {
            some: { organizationId },
          },
        },
      },
      {
        eventType: {
          team: teamWhere,
        },
      },
      {
        user: {
          teams: {
            some: {
              accepted: true,
              team: teamWhere,
            },
          },
        },
      },
    ],
  };
}

export function getOrganizationEventTypeWhere(organizationId: number): Prisma.EventTypeWhereInput {
  const teamWhere = getOrganizationTeamWhere(organizationId);

  return {
    OR: [
      {
        team: teamWhere,
      },
      {
        user: {
          profiles: {
            some: { organizationId },
          },
        },
      },
    ],
  };
}

export function getOrganizationMembershipWhere(organizationId: number): Prisma.MembershipWhereInput {
  return {
    accepted: true,
    team: getOrganizationTeamWhere(organizationId),
  };
}
