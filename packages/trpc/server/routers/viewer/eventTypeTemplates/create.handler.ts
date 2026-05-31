import { EventTypeTemplateService } from "@calcom/features/event-type-templates/lib/EventTypeTemplateService";

import type { TrpcSessionUser } from "../../../types";
import type { TEventTypeTemplateCreate } from "./eventTypeTemplate.schema";

type CreateOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TEventTypeTemplateCreate;
};

const createHandler = async ({ ctx, input }: CreateOptions) => {
  return EventTypeTemplateService.create(ctx.user.id, input);
};

export default createHandler;
