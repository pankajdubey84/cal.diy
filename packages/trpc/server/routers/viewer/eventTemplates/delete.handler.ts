import { EventTemplateService } from "@calcom/features/event-templates/lib/EventTemplateService";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import { TRPCError } from "@trpc/server";

import type { TDeleteEventTemplateInput } from "./eventTemplates.schema";

type DeleteOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: import("@calcom/prisma").PrismaClient;
  };
  input: TDeleteEventTemplateInput;
};

export async function deleteHandler({ ctx, input }: DeleteOptions) {
  const service = new EventTemplateService(ctx.prisma);
  const deleted = await service.delete(ctx.user.id, input.id);
  if (!deleted) {
    throw new TRPCError({ code: "NOT_FOUND" });
  }
  return { success: true as const };
}
