import { EventTypeTemplateService } from "@calcom/features/event-type-templates/lib/EventTypeTemplateService";

import type { TrpcSessionUser } from "../../../types";
import type { TEventTypeTemplateList } from "./eventTypeTemplate.schema";

type ListOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TEventTypeTemplateList;
};

const listHandler = async ({ ctx, input }: ListOptions) => {
  const organizationId =
    ctx.user.organizationId ?? ctx.user.organization?.id ?? ctx.user.profile?.organizationId ?? null;

  return EventTypeTemplateService.listAccessible(ctx.user.id, organizationId, input);
};

export default listHandler;
