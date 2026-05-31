import { EventTypeTemplateService } from "@calcom/features/event-type-templates/lib/EventTypeTemplateService";

import type { TrpcSessionUser } from "../../../types";
import type { TEventTypeTemplateUpdate } from "./eventTypeTemplate.schema";

type UpdateOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TEventTypeTemplateUpdate;
};

const updateHandler = async ({ ctx, input }: UpdateOptions) => {
  return EventTypeTemplateService.update(ctx.user.id, input);
};

export default updateHandler;
