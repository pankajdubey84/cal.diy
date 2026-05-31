import publicProcedure from "../../../procedures/publicProcedure";
import { router } from "../../../trpc";
import {
  ZRecommendTimesInputSchema,
  ZRecommendTimesOutputSchema,
} from "./recommendTimes.schema";

export const schedulingAssistantRouter = router({
  recommendTimes: publicProcedure
    .input(ZRecommendTimesInputSchema)
    .output(ZRecommendTimesOutputSchema)
    .query(async ({ ctx, input }) => {
      const { recommendTimesHandler } = await import("./recommendTimes.handler");

      return recommendTimesHandler({ ctx, input });
    }),
});
