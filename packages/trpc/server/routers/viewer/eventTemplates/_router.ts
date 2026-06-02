import authedProcedure from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import {
  ZApplyEventTemplateInput,
  ZCreateEventTemplateInput,
  ZDeleteEventTemplateInput,
  ZGetEventTemplateInput,
  ZListEventTemplatesInput,
  ZUpdateEventTemplateInput,
} from "./eventTemplates.schema";

export const eventTemplatesRouter = router({
  listScopeOptions: authedProcedure.query(async ({ ctx }) => {
    const { listScopeOptionsHandler } = await import("./listScopeOptions.handler");
    return listScopeOptionsHandler({ ctx });
  }),

  list: authedProcedure.input(ZListEventTemplatesInput).query(async ({ ctx, input }) => {
    const { listHandler } = await import("./list.handler");
    return listHandler({ ctx, input });
  }),

  get: authedProcedure.input(ZGetEventTemplateInput).query(async ({ ctx, input }) => {
    const { getHandler } = await import("./get.handler");
    return getHandler({ ctx, input });
  }),

  create: authedProcedure.input(ZCreateEventTemplateInput).mutation(async ({ ctx, input }) => {
    const { createHandler } = await import("./create.handler");
    return createHandler({ ctx, input });
  }),

  update: authedProcedure.input(ZUpdateEventTemplateInput).mutation(async ({ ctx, input }) => {
    const { updateHandler } = await import("./update.handler");
    return updateHandler({ ctx, input });
  }),

  delete: authedProcedure.input(ZDeleteEventTemplateInput).mutation(async ({ ctx, input }) => {
    const { deleteHandler } = await import("./delete.handler");
    return deleteHandler({ ctx, input });
  }),

  apply: authedProcedure.input(ZApplyEventTemplateInput).mutation(async ({ ctx, input }) => {
    const { applyHandler } = await import("./apply.handler");
    return applyHandler({ ctx, input });
  }),
});
