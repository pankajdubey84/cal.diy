import { ImpersonationService } from "@calcom/features/impersonation/lib/ImpersonationService";
import { signImpersonationToken } from "@calcom/features/impersonation/lib/signImpersonationToken";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";

type StopOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    session: {
      user: {
        id: number;
        impersonatedBy?: {
          id: number;
        };
      };
    };
  };
};

const stopImpersonationHandler = async ({ ctx }: StopOptions) => {
  const impersonatorId = ctx.session.user.impersonatedBy?.id;

  if (!impersonatorId) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Not currently impersonating a user" });
  }

  await ImpersonationService.endActiveSession(impersonatorId, ctx.user.id);

  const token = await signImpersonationToken({
    type: "stop",
    impersonatorId,
  });

  return { token };
};

export default stopImpersonationHandler;
