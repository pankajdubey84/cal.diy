import { MembershipService } from "@calcom/features/membership/services/membershipService";
import type { PrismaClient } from "@calcom/prisma";
import { EventTemplateScope } from "@calcom/prisma/enums";
import type { EventTemplate } from "@calcom/prisma/client";

type EventTemplateWithShares = EventTemplate & {
  teamShares: { teamId: number }[];
};

export async function canReadEventTemplate({
  prisma,
  userId,
  template,
}: {
  prisma: PrismaClient;
  userId: number;
  template: EventTemplateWithShares;
}): Promise<boolean> {
  if (template.createdById === userId) return true;

  switch (template.scope) {
    case EventTemplateScope.PERSONAL:
      return template.userId === userId;
    case EventTemplateScope.TEAM:
      if (!template.teamId) return false;
      return (await new MembershipService().checkMembership(template.teamId, userId)).isMember;
    case EventTemplateScope.ORGANIZATION: {
      if (template.organizationId) {
        const orgMembership = await new MembershipService().checkMembership(
          template.organizationId,
          userId
        );
        if (orgMembership.isMember) return true;
      }
      const sharedTeamIds = template.teamShares.map((share) => share.teamId);
      if (sharedTeamIds.length === 0) return false;
      const memberships = await prisma.membership.findMany({
        where: {
          userId,
          teamId: { in: sharedTeamIds },
          accepted: true,
        },
        select: { teamId: true },
      });
      return memberships.length > 0;
    }
    default:
      return false;
  }
}

export async function canManageEventTemplate({
  prisma,
  userId,
  template,
}: {
  prisma: PrismaClient;
  userId: number;
  template: EventTemplateWithShares;
}): Promise<boolean> {
  if (template.createdById === userId) return true;

  switch (template.scope) {
    case EventTemplateScope.PERSONAL:
      return template.userId === userId;
    case EventTemplateScope.TEAM:
      if (!template.teamId) return false;
      return (await new MembershipService().checkMembership(template.teamId, userId)).isAdmin;
    case EventTemplateScope.ORGANIZATION:
      if (!template.organizationId) return false;
      return (await new MembershipService().checkMembership(template.organizationId, userId)).isAdmin;
    default:
      return false;
  }
}

export async function assertTeamScopeAccess({
  prisma,
  userId,
  teamId,
  requireAdmin,
}: {
  prisma: PrismaClient;
  userId: number;
  teamId: number;
  requireAdmin: boolean;
}): Promise<void> {
  const membership = await new MembershipService().checkMembership(teamId, userId);
  if (!membership.isMember) {
    throw new Error("NOT_FOUND");
  }
  if (requireAdmin && !membership.isAdmin) {
    throw new Error("FORBIDDEN");
  }

  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { isOrganization: true, parentId: true },
  });
  if (!team) {
    throw new Error("NOT_FOUND");
  }
}

export async function resolveOrganizationIdForTeam(
  prisma: PrismaClient,
  teamId: number
): Promise<number | null> {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { id: true, isOrganization: true, parentId: true },
  });
  if (!team) return null;
  if (team.isOrganization) return team.id;
  return team.parentId;
}

export function validateScopeOwnership({
  scope,
  userId,
  teamId,
  organizationId,
}: {
  scope: EventTemplateScope;
  userId: number;
  teamId?: number | null;
  organizationId?: number | null;
}): { userId: number | null; teamId: number | null; organizationId: number | null } {
  switch (scope) {
    case EventTemplateScope.PERSONAL:
      return { userId, teamId: null, organizationId: null };
    case EventTemplateScope.TEAM:
      if (!teamId) throw new Error("TEAM_REQUIRED");
      return { userId: null, teamId, organizationId: null };
    case EventTemplateScope.ORGANIZATION:
      if (!organizationId) throw new Error("ORG_REQUIRED");
      return { userId: null, teamId: null, organizationId };
    default:
      throw new Error("INVALID_SCOPE");
  }
}

export async function assertSharedTeamsInOrganization({
  prisma,
  organizationId,
  sharedTeamIds,
}: {
  prisma: PrismaClient;
  organizationId: number;
  sharedTeamIds: number[];
}): Promise<void> {
  if (sharedTeamIds.length === 0) return;

  const teams = await prisma.team.findMany({
    where: { id: { in: sharedTeamIds } },
    select: { id: true, parentId: true, isOrganization: true },
  });

  if (teams.length !== sharedTeamIds.length) {
    throw new Error("INVALID_SHARE_TEAMS");
  }

  const invalid = teams.some(
    (team) => team.id !== organizationId && team.parentId !== organizationId && !team.isOrganization
  );
  if (invalid) {
    throw new Error("INVALID_SHARE_TEAMS");
  }
}
