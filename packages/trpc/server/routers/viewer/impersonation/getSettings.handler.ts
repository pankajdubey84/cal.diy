import { ImpersonationService } from "@calcom/features/impersonation/lib/ImpersonationService";

import type { TrpcSessionUser } from "../../../types";

type GetSettingsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
};

const getSettingsHandler = async ({ ctx }: GetSettingsOptions) => {
  const service = new ImpersonationService();
  return service.getSettings(ctx.user.id);
};

export default getSettingsHandler;
