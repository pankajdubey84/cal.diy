import { EventTypeTemplateService } from "@calcom/features/event-type-templates/lib/EventTypeTemplateService";

import type { TrpcSessionUser } from "../../../types";
import type { TEventTypeTemplateDelete } from "./eventTypeTemplate.schema";

type DeleteOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TEventTypeTemplateDelete;
};

const deleteHandler = async ({ ctx, input }: DeleteOptions) => {
  await EventTypeTemplateService.delete(ctx.user.id, input.id);
  return { success: true };
};

export default deleteHandler;
