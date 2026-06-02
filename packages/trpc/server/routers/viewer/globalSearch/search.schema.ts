import { z } from "zod";

import {
  DEFAULT_RESULTS_PER_CATEGORY,
  MAX_RESULTS_PER_CATEGORY,
  MAX_SEARCH_QUERY_LENGTH,
  MIN_SEARCH_QUERY_LENGTH,
} from "@calcom/features/organization-search/lib/service/OrganizationGlobalSearchService";

export const ZGlobalSearchInputSchema = z
  .object({
    query: z.string().trim().min(MIN_SEARCH_QUERY_LENGTH).max(MAX_SEARCH_QUERY_LENGTH),
    limitPerCategory: z
      .number()
      .int()
      .min(1)
      .max(MAX_RESULTS_PER_CATEGORY)
      .default(DEFAULT_RESULTS_PER_CATEGORY),
  })
  .strict();

export type TGlobalSearchInputSchema = z.infer<typeof ZGlobalSearchInputSchema>;
