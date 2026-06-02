import { EventTemplateService } from "@calcom/features/event-templates/lib/EventTemplateService";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import { Prisma } from "@calcom/prisma/client";
import { TRPCError } from "@trpc/server";

import type { TApplyEventTemplateInput } from "./eventTemplates.schema";

type ApplyOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: import("@calcom/prisma").PrismaClient;
  };
  input: TApplyEventTemplateInput;
};

export async function applyHandler({ ctx, input }: ApplyOptions) {
  const service = new EventTemplateService(ctx.prisma);
  const profileId = ctx.user.profile?.id ?? null;

  try {
    const result = await service.apply(
      {
        id: ctx.user.id,
        email: ctx.user.email,
        metadata: ctx.user.metadata ?? {},
      },
      input,
      profileId
    );
    if (!result) {
      throw new TRPCError({ code: "NOT_FOUND" });
    }
    return result;
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "URL Slug already exists for given user." });
    }
    throw new TRPCError({ code: "BAD_REQUEST" });
  }
}
