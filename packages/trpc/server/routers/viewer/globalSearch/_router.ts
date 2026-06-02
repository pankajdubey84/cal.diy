import { authedOrgAdminProcedure } from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import { ZGlobalSearchInputSchema } from "./search.schema";

export const globalSearchRouter = router({
  search: authedOrgAdminProcedure.input(ZGlobalSearchInputSchema).query(async ({ ctx, input }) => {
    const { globalSearchHandler } = await import("./search.handler");

    return globalSearchHandler({
      ctx,
      input,
    });
  }),
});
