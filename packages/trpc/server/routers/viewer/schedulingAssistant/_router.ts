import authedProcedure from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import { ZRecommendMeetingTimesInputSchema } from "./recommend.schema";

export const schedulingAssistantRouter = router({
  recommend: authedProcedure.input(ZRecommendMeetingTimesInputSchema).query(async ({ ctx, input }) => {
    const { recommendMeetingTimesHandler } = await import("./recommend.handler");

    return recommendMeetingTimesHandler({ ctx, input });
  }),
});
