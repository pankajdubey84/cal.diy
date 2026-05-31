import { OrganizationGlobalSearchService } from "@calcom/features/organization-search/lib/OrganizationGlobalSearchService";
import type { PrismaClient } from "@calcom/prisma/client";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";
import type { TOrganizationGlobalSearchInputSchema } from "./globalSearch.schema";

type GlobalSearchOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: PrismaClient;
  };
  input: TOrganizationGlobalSearchInputSchema;
};

export const organizationGlobalSearchHandler = async ({ ctx, input }: GlobalSearchOptions) => {
  const organizationId = ctx.user.organizationId;

  if (!organizationId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "You must be part of an organization to search.",
    });
  }

  if (!ctx.user.organization?.isOrgAdmin) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only organization administrators can use global search.",
    });
  }

  const searchService = new OrganizationGlobalSearchService(ctx.prisma);

  return searchService.search({
    organizationId,
    query: input.query,
    limitPerCategory: input.limitPerCategory,
  });
};
