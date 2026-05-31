import { EventTypeTemplateService } from "@calcom/features/event-type-templates/lib/EventTypeTemplateService";

import type { TrpcSessionUser } from "../../../types";
import type { TEventTypeTemplateApply } from "./eventTypeTemplate.schema";

type ApplyOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TEventTypeTemplateApply;
};

const applyHandler = async ({ ctx, input }: ApplyOptions) => {
  const eventType = await EventTypeTemplateService.applyToEventType(
    ctx.user.id,
    input.templateId,
    input.eventTypeId
  );
  return { eventType };
};

export default applyHandler;
