import { createNextApiHandler } from "@calcom/trpc/server/createNextApiHandler";
import { schedulingAssistantRouter } from "@calcom/trpc/server/routers/viewer/schedulingAssistant/_router";

export default createNextApiHandler(schedulingAssistantRouter);
