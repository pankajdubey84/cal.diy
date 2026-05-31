import prisma from "@calcom/prisma";
import { MembershipRole, UserPermissionRole } from "@calcom/prisma/enums";
import { TRPCError } from "@trpc/server";

type CanImpersonateInput = {
  actorId: number;
  actorRole: UserPermissionRole | "INACTIVE_ADMIN";
  actorOrgId?: number | null;
  targetUserId: number;
};

export class ImpersonationService {
  static async canImpersonate({ actorId, actorRole, actorOrgId, targetUserId }: CanImpersonateInput) {
    if (actorId === targetUserId) {
      return false;
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        role: true,
        locked: true,
        disableImpersonation: true,
        organizationId: true,
        teams: {
          select: {
            teamId: true,
          },
        },
      },
    });

    if (!targetUser || targetUser.locked || targetUser.disableImpersonation) {
      return false;
    }

    if (targetUser.role === UserPermissionRole.ADMIN) {
      return false;
    }

    if (actorRole === UserPermissionRole.ADMIN) {
      return true;
    }

    if (!actorOrgId) {
      return false;
    }

    const actorMembership = await prisma.membership.findFirst({
      where: {
        userId: actorId,
        teamId: actorOrgId,
        role: {
          in: [MembershipRole.ADMIN, MembershipRole.OWNER],
        },
      },
      select: { id: true },
    });

    if (!actorMembership) {
      return false;
    }

    const targetInOrg =
      targetUser.organizationId === actorOrgId ||
      targetUser.teams.some((membership) => membership.teamId === actorOrgId);

    return targetInOrg;
  }

  static async assertCanImpersonate(input: CanImpersonateInput) {
    const allowed = await this.canImpersonate(input);
    if (!allowed) {
      throw new TRPCError({ code: "FORBIDDEN", message: "impersonation_not_allowed" });
    }
  }

  static async createAuditRecord(impersonatorId: number, targetUserId: number) {
    return prisma.impersonation.create({
      data: {
        impersonatedById: impersonatorId,
        impersonatedUserId: targetUserId,
      },
    });
  }

  static async endActiveSession(impersonatorId: number, targetUserId: number) {
    await prisma.impersonation.updateMany({
      where: {
        impersonatedById: impersonatorId,
        impersonatedUserId: targetUserId,
        endedAt: null,
      },
      data: {
        endedAt: new Date(),
      },
    });
  }
}
