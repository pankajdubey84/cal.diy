import { EventTemplateService } from "@calcom/features/event-templates/lib/EventTemplateService";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import { TRPCError } from "@trpc/server";

import type { TGetEventTemplateInput } from "./eventTemplates.schema";

type GetOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: import("@calcom/prisma").PrismaClient;
  };
  input: TGetEventTemplateInput;
};

export async function getHandler({ ctx, input }: GetOptions) {
  const service = new EventTemplateService(ctx.prisma);
  const template = await service.getById(ctx.user.id, input.id);
  if (!template) {
    throw new TRPCError({ code: "NOT_FOUND" });
  }
  return template;
}
