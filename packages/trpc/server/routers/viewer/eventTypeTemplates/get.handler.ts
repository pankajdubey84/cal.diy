import { EventTypeTemplateService } from "@calcom/features/event-type-templates/lib/EventTypeTemplateService";

import type { TrpcSessionUser } from "../../../types";
import type { TEventTypeTemplateGet } from "./eventTypeTemplate.schema";

type GetOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TEventTypeTemplateGet;
};

const getHandler = async ({ ctx, input }: GetOptions) => {
  return EventTypeTemplateService.assertCanAccessTemplate(ctx.user.id, input.id);
};

export default getHandler;
