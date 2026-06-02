import { EventTemplateService } from "@calcom/features/event-templates/lib/EventTemplateService";
import type { TrpcSessionUser } from "@calcom/trpc/server/types";

import type { TListEventTemplatesInput } from "./eventTemplates.schema";

type ListOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: import("@calcom/prisma").PrismaClient;
  };
  input: TListEventTemplatesInput;
};

export async function listHandler({ ctx, input }: ListOptions) {
  const service = new EventTemplateService(ctx.prisma);
  return service.listAccessible(ctx.user.id, input);
}
