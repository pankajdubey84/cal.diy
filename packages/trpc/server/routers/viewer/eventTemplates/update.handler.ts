import { EventTemplateService } from "@calcom/features/event-templates/lib/EventTemplateService";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import { TRPCError } from "@trpc/server";

import type { TUpdateEventTemplateInput } from "./eventTemplates.schema";

type UpdateOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: import("@calcom/prisma").PrismaClient;
  };
  input: TUpdateEventTemplateInput;
};

function mapScopeError(error: unknown): TRPCError {
  const message = error instanceof Error ? error.message : "Failed to update template";
  if (message === "NOT_FOUND" || message === "FORBIDDEN") {
    return new TRPCError({ code: "NOT_FOUND" });
  }
  return new TRPCError({ code: "BAD_REQUEST", message });
}

export async function updateHandler({ ctx, input }: UpdateOptions) {
  const service = new EventTemplateService(ctx.prisma);
  try {
    const template = await service.update(ctx.user.id, input);
    if (!template) {
      throw new TRPCError({ code: "NOT_FOUND" });
    }
    return template;
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw mapScopeError(error);
  }
}
