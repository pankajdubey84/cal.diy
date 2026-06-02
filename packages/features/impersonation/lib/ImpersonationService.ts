import logger from "@calcom/lib/logger";
import prisma from "@calcom/prisma";
import type { UserPermissionRole } from "@calcom/prisma/enums";

import { authorizeImpersonation } from "./authorizeImpersonation";
import { signImpersonationToken } from "./signImpersonationToken";

const log = logger.getSubLogger({ prefix: ["ImpersonationService"] });

type StartImpersonationInput = {
  impersonatorId: number;
  impersonatorRole: UserPermissionRole;
  targetUserId: number;
  organizationId?: number;
  teamId?: number;
};

export class ImpersonationService {
  async startImpersonation({
    impersonatorId,
    impersonatorRole,
    targetUserId,
    organizationId,
    teamId,
  }: StartImpersonationInput) {
    await authorizeImpersonation({
      impersonatorId,
      impersonatorRole,
      targetUserId,
      organizationId,
      teamId,
    });

    await prisma.impersonations.create({
      data: {
        impersonatedUserId: targetUserId,
        impersonatedById: impersonatorId,
      },
    });

    log.info("Impersonation started", {
      impersonatorId,
      targetUserId,
      organizationId,
      teamId,
    });

    const token = await signImpersonationToken({
      type: "start",
      targetUserId,
      impersonatedById: impersonatorId,
    });

    return { token };
  }

  async stopImpersonation({
    impersonatorId,
    currentUserId,
  }: {
    impersonatorId: number;
    currentUserId: number;
  }) {
    log.info("Impersonation stopped", {
      impersonatorId,
      currentUserId,
    });

    const token = await signImpersonationToken({
      type: "stop",
      targetUserId: impersonatorId,
    });

    return { token };
  }

  async getSettings(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { disableImpersonation: true },
    });

    if (!user) {
      throw new Error("User not found");
    }

    return { disableImpersonation: user.disableImpersonation };
  }

  async updateSettings(userId: number, disableImpersonation: boolean) {
    await prisma.user.update({
      where: { id: userId },
      data: { disableImpersonation },
    });

    return { disableImpersonation };
  }
}
