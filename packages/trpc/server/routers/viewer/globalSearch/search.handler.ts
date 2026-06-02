import { OrganizationGlobalSearchService } from "@calcom/features/organization-search/lib/service/OrganizationGlobalSearchService";
import { getTranslation } from "@calcom/i18n/server";
import prisma from "@calcom/prisma";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";
import type { TGlobalSearchInputSchema } from "./search.schema";

type GlobalSearchOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TGlobalSearchInputSchema;
};

export const globalSearchHandler = async ({ ctx, input }: GlobalSearchOptions) => {
  const { user } = ctx;
  const organizationId = user.organizationId;

  if (!organizationId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "You are not a member of any organization.",
    });
  }

  const t = await getTranslation(user.locale ?? "en", "common");
  const searchService = new OrganizationGlobalSearchService({ prismaClient: prisma });

  try {
    const results = await searchService.search({
      organizationId,
      query: input.query,
      limitPerCategory: input.limitPerCategory,
    });

    return { results };
  } catch (error) {
    if (error instanceof Error && error.message === "QUERY_TOO_SHORT") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: t("org_global_search_query_too_short"),
      });
    }

    if (error instanceof Error && error.message === "QUERY_TOO_LONG") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: t("org_global_search_query_too_long"),
      });
    }

    throw error;
  }
};
