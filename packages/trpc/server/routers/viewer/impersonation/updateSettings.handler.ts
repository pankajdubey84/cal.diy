import { ImpersonationService } from "@calcom/features/impersonation/lib/ImpersonationService";

import type { TrpcSessionUser } from "../../../types";
import type { TImpersonationUpdateSettingsInputSchema } from "./impersonation.schema";

type UpdateSettingsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TImpersonationUpdateSettingsInputSchema;
};

const updateSettingsHandler = async ({ ctx, input }: UpdateSettingsOptions) => {
  const service = new ImpersonationService();
  return service.updateSettings(ctx.user.id, input.disableImpersonation);
};

export default updateSettingsHandler;
