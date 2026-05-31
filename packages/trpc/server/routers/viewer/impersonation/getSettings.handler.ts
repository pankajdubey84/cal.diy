import prisma from "@calcom/prisma";

import type { TrpcSessionUser } from "../../../types";

type GetSettingsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
};

const getImpersonationSettingsHandler = async ({ ctx }: GetSettingsOptions) => {
  const user = await prisma.user.findUnique({
    where: { id: ctx.user.id },
    select: {
      disableImpersonation: true,
    },
  });

  return {
    disableImpersonation: user?.disableImpersonation ?? false,
  };
};

export default getImpersonationSettingsHandler;
