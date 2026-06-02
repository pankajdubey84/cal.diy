import { ImpersonationService } from "@calcom/features/impersonation/lib/ImpersonationService";
import prisma from "@calcom/prisma";
import { UserPermissionRole } from "@calcom/prisma/enums";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";
import type { TImpersonationStartInputSchema } from "./impersonation.schema";

type StartOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TImpersonationStartInputSchema;
};

async function resolveTargetUserId(input: TImpersonationStartInputSchema): Promise<number> {
  if (input.userId) {
    return input.userId;
  }

  const user = await prisma.user.findFirst({
    where: {
      username: {
        equals: input.username,
        mode: "insensitive",
      },
    },
    select: { id: true },
  });

  if (!user) {
    throw new TRPCError({ code: "NOT_FOUND", message: "user_not_found" });
  }

  return user.id;
}

const startHandler = async ({ ctx, input }: StartOptions) => {
  if (input.username && ctx.user.role !== UserPermissionRole.ADMIN) {
    throw new TRPCError({ code: "FORBIDDEN", message: "not_authorized_to_impersonate" });
  }

  const targetUserId = await resolveTargetUserId(input);
  const service = new ImpersonationService();

  return service.startImpersonation({
    impersonatorId: ctx.user.id,
    impersonatorRole: ctx.user.role,
    targetUserId,
    organizationId: input.organizationId,
    teamId: input.teamId,
  });
};

export default startHandler;
