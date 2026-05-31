import type { Prisma } from "@calcom/prisma/client";
import type { EventTypeTemplate } from "@calcom/prisma/client";
import type { EventTypeMetadata } from "@calcom/prisma/zod-utils";

import type { AttendeeMessaging } from "./schemas";

type TemplateWithMessaging = Pick<
  EventTypeTemplate,
  "description" | "instructions" | "attendeeMessaging" | "length" | "locations" | "metadata"
>;

export function buildMetadataFromTemplate(
  existingMetadata: EventTypeMetadata | null | undefined,
  template: TemplateWithMessaging
): Prisma.InputJsonObject {
  const attendeeMessaging = (template.attendeeMessaging ?? null) as AttendeeMessaging | null;
  const templateMetadata = (template.metadata ?? {}) as Record<string, unknown>;

  return {
    ...(existingMetadata ?? {}),
    ...templateMetadata,
    ...(template.instructions
      ? { eventTemplateInstructions: template.instructions }
      : {}),
    ...(attendeeMessaging
      ? { eventTemplateAttendeeMessaging: attendeeMessaging }
      : {}),
  } as Prisma.InputJsonObject;
}

export function getEventTypeDataFromTemplate(template: TemplateWithMessaging) {
  return {
    description: template.description ?? undefined,
    length: template.length,
    locations: template.locations ?? undefined,
    metadata: buildMetadataFromTemplate(null, template),
  };
}
