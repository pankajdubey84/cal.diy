import authedProcedure from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import {
  ZEventTypeTemplateApplySchema,
  ZEventTypeTemplateCreateSchema,
  ZEventTypeTemplateDeleteSchema,
  ZEventTypeTemplateGetSchema,
  ZEventTypeTemplateListSchema,
  ZEventTypeTemplateUpdateSchema,
} from "./eventTypeTemplate.schema";

export const eventTypeTemplatesRouter = router({
  list: authedProcedure.input(ZEventTypeTemplateListSchema).query(async (opts) => {
    const { default: handler } = await import("./list.handler");
    return handler(opts);
  }),
  get: authedProcedure.input(ZEventTypeTemplateGetSchema).query(async (opts) => {
    const { default: handler } = await import("./get.handler");
    return handler(opts);
  }),
  create: authedProcedure.input(ZEventTypeTemplateCreateSchema).mutation(async (opts) => {
    const { default: handler } = await import("./create.handler");
    return handler(opts);
  }),
  update: authedProcedure.input(ZEventTypeTemplateUpdateSchema).mutation(async (opts) => {
    const { default: handler } = await import("./update.handler");
    return handler(opts);
  }),
  delete: authedProcedure.input(ZEventTypeTemplateDeleteSchema).mutation(async (opts) => {
    const { default: handler } = await import("./delete.handler");
    return handler(opts);
  }),
  apply: authedProcedure.input(ZEventTypeTemplateApplySchema).mutation(async (opts) => {
    const { default: handler } = await import("./apply.handler");
    return handler(opts);
  }),
});
