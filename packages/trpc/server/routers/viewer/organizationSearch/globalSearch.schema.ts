import { z } from "zod";

export const ZOrganizationGlobalSearchInputSchema = z.object({
  query: z.string().trim().min(2).max(200),
  limitPerCategory: z.number().min(1).max(20).optional(),
});

export type TOrganizationGlobalSearchInputSchema = z.infer<typeof ZOrganizationGlobalSearchInputSchema>;
