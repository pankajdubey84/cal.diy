import prisma from "@calcom/prisma";

import type { TrpcSessionUser } from "../../../types";
import type { TImpersonationSettingsSchema } from "./impersonation.schema";

type SettingsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TImpersonationSettingsSchema;
};

const updateImpersonationSettingsHandler = async ({ ctx, input }: SettingsOptions) => {
  await prisma.user.update({
    where: { id: ctx.user.id },
    data: {
      disableImpersonation: input.disableImpersonation,
    },
  });

  return { success: true };
};

export default updateImpersonationSettingsHandler;
