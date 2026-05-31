import { authedOrgAdminProcedure } from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import { ZOrganizationGlobalSearchInputSchema } from "./globalSearch.schema";

export const organizationSearchRouter = router({
  global: authedOrgAdminProcedure.input(ZOrganizationGlobalSearchInputSchema).query(async ({ ctx, input }) => {
    const { organizationGlobalSearchHandler } = await import("./globalSearch.handler");

    return organizationGlobalSearchHandler({ ctx, input });
  }),
});
