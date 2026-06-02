import authedProcedure from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import {
  ZImpersonationStartInputSchema,
  ZImpersonationUpdateSettingsInputSchema,
} from "./impersonation.schema";

export const impersonationRouter = router({
  start: authedProcedure.input(ZImpersonationStartInputSchema).mutation(async (opts) => {
    const { default: handler } = await import("./start.handler");
    return handler(opts);
  }),
  stop: authedProcedure.mutation(async (opts) => {
    const { default: handler } = await import("./stop.handler");
    return handler(opts);
  }),
  getSettings: authedProcedure.query(async (opts) => {
    const { default: handler } = await import("./getSettings.handler");
    return handler(opts);
  }),
  updateSettings: authedProcedure.input(ZImpersonationUpdateSettingsInputSchema).mutation(async (opts) => {
    const { default: handler } = await import("./updateSettings.handler");
    return handler(opts);
  }),
});
