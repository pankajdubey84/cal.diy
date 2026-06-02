import { EventTemplateService } from "@calcom/features/event-templates/lib/EventTemplateService";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import { TRPCError } from "@trpc/server";

import type { TCreateEventTemplateInput } from "./eventTemplates.schema";

type CreateOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: import("@calcom/prisma").PrismaClient;
  };
  input: TCreateEventTemplateInput;
};

function mapScopeError(error: unknown): TRPCError {
  const message = error instanceof Error ? error.message : "Failed to create template";
  if (message === "NOT_FOUND") {
    return new TRPCError({ code: "NOT_FOUND" });
  }
  if (message === "FORBIDDEN") {
    return new TRPCError({ code: "NOT_FOUND" });
  }
  return new TRPCError({ code: "BAD_REQUEST", message });
}

export async function createHandler({ ctx, input }: CreateOptions) {
  const service = new EventTemplateService(ctx.prisma);
  try {
    return await service.create(ctx.user.id, input);
  } catch (error) {
    throw mapScopeError(error);
  }
}
