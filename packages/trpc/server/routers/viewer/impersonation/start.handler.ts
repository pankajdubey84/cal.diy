import { ImpersonationService } from "@calcom/features/impersonation/lib/ImpersonationService";
import { signImpersonationToken } from "@calcom/features/impersonation/lib/signImpersonationToken";
import prisma from "@calcom/prisma";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";
import type { TImpersonationStartSchema } from "./impersonation.schema";

type StartOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    session: {
      user: {
        impersonatedBy?: {
          id: number;
        };
        org?: {
          id: number;
        };
      };
    };
  };
  input: TImpersonationStartSchema;
};

const startImpersonationHandler = async ({ ctx, input }: StartOptions) => {
  if (ctx.session.user.impersonatedBy?.id) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Already impersonating a user. Stop the current session first.",
    });
  }

  let targetUserId = input.userId;

  if (!targetUserId && input.usernameOrEmail) {
    const query = input.usernameOrEmail.trim().toLowerCase();
    const targetUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: query }, { username: query }],
      },
      select: { id: true },
    });

    if (!targetUser) {
      throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
    }

    targetUserId = targetUser.id;
  }

  if (!targetUserId) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Target user is required" });
  }

  await ImpersonationService.assertCanImpersonate({
    actorId: ctx.user.id,
    actorRole: ctx.user.role,
    actorOrgId: ctx.session.user.org?.id ?? ctx.user.organizationId ?? ctx.user.organization?.id,
    targetUserId,
  });

  const token = await signImpersonationToken({
    type: "start",
    impersonatorId: ctx.user.id,
    targetUserId,
  });

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { username: true },
  });

  return {
    token,
    username: targetUser?.username ?? null,
  };
};

export default startImpersonationHandler;
