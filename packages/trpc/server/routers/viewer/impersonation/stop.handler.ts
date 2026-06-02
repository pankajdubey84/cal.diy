import { ImpersonationService } from "@calcom/features/impersonation/lib/ImpersonationService";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";

type StopOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    session: {
      user: {
        impersonatedBy?: {
          id: number;
        };
      };
    };
  };
};

const stopHandler = async ({ ctx }: StopOptions) => {
  const impersonatorId = ctx.session.user.impersonatedBy?.id;

  if (!impersonatorId) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "not_impersonating" });
  }

  const service = new ImpersonationService();

  return service.stopImpersonation({
    impersonatorId,
    currentUserId: ctx.user.id,
  });
};

export default stopHandler;
