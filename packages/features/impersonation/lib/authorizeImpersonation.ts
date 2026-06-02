import logger from "@calcom/lib/logger";
import prisma from "@calcom/prisma";
import { MembershipRole, UserPermissionRole } from "@calcom/prisma/enums";
import { TRPCError } from "@trpc/server";

const log = logger.getSubLogger({ prefix: ["authorizeImpersonation"] });

type AuthorizeImpersonationInput = {
  impersonatorId: number;
  impersonatorRole: UserPermissionRole;
  targetUserId: number;
  organizationId?: number;
  teamId?: number;
};

async function isOrgAdminForUser({
  adminUserId,
  memberUserId,
  organizationId,
}: {
  adminUserId: number;
  memberUserId: number;
  organizationId: number;
}) {
  const orgSettings = await prisma.organizationSettings.findUnique({
    where: { organizationId },
    select: { isAdminReviewed: true },
  });

  if (!orgSettings?.isAdminReviewed) {
    return false;
  }

  const adminMembership = await prisma.membership.findUnique({
    where: {
      userId_teamId: {
        userId: adminUserId,
        teamId: organizationId,
      },
    },
    select: { role: true, accepted: true },
  });

  if (
    !adminMembership?.accepted ||
    (adminMembership.role !== MembershipRole.ADMIN && adminMembership.role !== MembershipRole.OWNER)
  ) {
    return false;
  }

  const memberMembership = await prisma.membership.findUnique({
    where: {
      userId_teamId: {
        userId: memberUserId,
        teamId: organizationId,
      },
    },
    select: {
      accepted: true,
      disableImpersonation: true,
    },
  });

  return !!memberMembership?.accepted && !memberMembership.disableImpersonation;
}

async function isTeamAdminForUser({
  adminUserId,
  memberUserId,
  teamId,
}: {
  adminUserId: number;
  memberUserId: number;
  teamId: number;
}) {
  const adminMembership = await prisma.membership.findUnique({
    where: {
      userId_teamId: {
        userId: adminUserId,
        teamId,
      },
    },
    select: { role: true, accepted: true },
  });

  if (
    !adminMembership?.accepted ||
    (adminMembership.role !== MembershipRole.ADMIN && adminMembership.role !== MembershipRole.OWNER)
  ) {
    return false;
  }

  const memberMembership = await prisma.membership.findUnique({
    where: {
      userId_teamId: {
        userId: memberUserId,
        teamId,
      },
    },
    select: {
      accepted: true,
      disableImpersonation: true,
    },
  });

  return !!memberMembership?.accepted && !memberMembership.disableImpersonation;
}

export async function authorizeImpersonation({
  impersonatorId,
  impersonatorRole,
  targetUserId,
  organizationId,
  teamId,
}: AuthorizeImpersonationInput): Promise<void> {
  if (impersonatorId === targetUserId) {
    throw new TRPCError({ code: "FORBIDDEN", message: "cannot_impersonate_self" });
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      locked: true,
      disableImpersonation: true,
    },
  });

  if (!targetUser || targetUser.locked) {
    throw new TRPCError({ code: "NOT_FOUND", message: "user_not_found" });
  }

  if (targetUser.disableImpersonation) {
    throw new TRPCError({ code: "FORBIDDEN", message: "user_disabled_impersonation" });
  }

  if (impersonatorRole === UserPermissionRole.ADMIN) {
    log.info("System admin authorized to impersonate user", {
      impersonatorId,
      targetUserId,
    });
    return;
  }

  if (organizationId) {
    const authorized = await isOrgAdminForUser({
      adminUserId: impersonatorId,
      memberUserId: targetUserId,
      organizationId,
    });
    if (authorized) {
      log.info("Organization admin authorized to impersonate user", {
        impersonatorId,
        targetUserId,
        organizationId,
      });
      return;
    }
  }

  if (teamId) {
    const authorized = await isTeamAdminForUser({
      adminUserId: impersonatorId,
      memberUserId: targetUserId,
      teamId,
    });
    if (authorized) {
      log.info("Team admin authorized to impersonate user", {
        impersonatorId,
        targetUserId,
        teamId,
      });
      return;
    }
  }

  throw new TRPCError({ code: "FORBIDDEN", message: "not_authorized_to_impersonate" });
}
