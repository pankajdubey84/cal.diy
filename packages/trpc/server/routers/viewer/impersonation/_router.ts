import authedProcedure from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import {
  ZImpersonationSettingsSchema,
  ZImpersonationStartSchema,
} from "./impersonation.schema";

export const impersonationRouter = router({
  getSettings: authedProcedure.query(async (opts) => {
    const { default: handler } = await import("./getSettings.handler");
    return handler(opts);
  }),
  updateSettings: authedProcedure.input(ZImpersonationSettingsSchema).mutation(async (opts) => {
    const { default: handler } = await import("./updateSettings.handler");
    return handler(opts);
  }),
  start: authedProcedure.input(ZImpersonationStartSchema).mutation(async (opts) => {
    const { default: handler } = await import("./start.handler");
    return handler(opts);
  }),
  stop: authedProcedure.mutation(async (opts) => {
    const { default: handler } = await import("./stop.handler");
    return handler(opts);
  }),
});
