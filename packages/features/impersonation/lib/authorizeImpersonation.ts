import { checkIfUserBelongsToActiveTeam } from "@calcom/features/auth/lib/next-auth-options";
import { ProfileRepository } from "@calcom/features/profile/repositories/ProfileRepository";
import logger from "@calcom/lib/logger";
import prisma from "@calcom/prisma";
import { UserPermissionRole } from "@calcom/prisma/enums";
import type { User } from "next-auth";

import { ImpersonationService } from "./ImpersonationService";
import { verifyImpersonationToken } from "./signImpersonationToken";

const log = logger.getSubLogger({ prefix: ["authorizeImpersonation"] });

const userWithTeamsSelect = {
  id: true,
  uuid: true,
  username: true,
  name: true,
  email: true,
  role: true,
  locale: true,
  teams: {
    include: {
      team: {
        select: {
          id: true,
          metadata: true,
        },
      },
    },
  },
} as const;

async function loadUserForSession(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: userWithTeamsSelect,
  });

  if (!user) {
    return null;
  }

  const allProfiles = await ProfileRepository.findAllProfilesForUserIncludingMovedUser(user);
  const hasActiveTeams = checkIfUserBelongsToActiveTeam(user);

  return {
    user,
    allProfiles,
    hasActiveTeams,
  };
}

export async function authorizeImpersonation(
  credentials: Record<"token", string> | undefined
): Promise<User | null> {
  if (!credentials?.token) {
    throw new Error("Missing impersonation token");
  }

  const payload = await verifyImpersonationToken(credentials.token);
  const impersonator = await prisma.user.findUnique({
    where: { id: payload.impersonatorId },
    select: {
      id: true,
      uuid: true,
      role: true,
      locked: true,
      organizationId: true,
    },
  });

  if (!impersonator || impersonator.locked) {
    throw new Error("Impersonator not found");
  }

  if (payload.type === "stop") {
    const sessionUser = await loadUserForSession(payload.impersonatorId);

    if (!sessionUser) {
      throw new Error("Impersonator not found");
    }

    return {
      id: sessionUser.user.id,
      email: sessionUser.user.email,
      name: sessionUser.user.name,
      username: sessionUser.user.username,
      role: sessionUser.user.role,
      belongsToActiveTeam: sessionUser.hasActiveTeams,
      profile: sessionUser.allProfiles[0],
    };
  }

  await ImpersonationService.assertCanImpersonate({
    actorId: payload.impersonatorId,
    actorRole: impersonator.role,
    actorOrgId: impersonator.organizationId,
    targetUserId: payload.targetUserId,
  });

  const targetSessionUser = await loadUserForSession(payload.targetUserId);

  if (!targetSessionUser) {
    throw new Error("Target user not found");
  }

  await ImpersonationService.createAuditRecord(payload.impersonatorId, payload.targetUserId);

  log.info("Starting impersonation session", {
    impersonatorId: payload.impersonatorId,
    targetUserId: payload.targetUserId,
  });

  return {
    id: targetSessionUser.user.id,
    email: targetSessionUser.user.email,
    name: targetSessionUser.user.name,
    username: targetSessionUser.user.username,
    role: targetSessionUser.user.role as UserPermissionRole,
    belongsToActiveTeam: targetSessionUser.hasActiveTeams,
    profile: targetSessionUser.allProfiles[0],
    impersonatedBy: {
      id: impersonator.id,
      uuid: impersonator.uuid,
      role: impersonator.role,
    },
  };
}
