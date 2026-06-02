import { eventTypeLocations } from "@calcom/prisma/zod-utils";
import { EventTemplateScope, SchedulingType } from "@calcom/prisma/enums";
import { z } from "zod";

const MAX_TEMPLATE_TEXT_LENGTH = 10000;
const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;

export const templateTextField = z.string().max(MAX_TEMPLATE_TEXT_LENGTH).optional().nullable();

export const ZEventTemplateScope = z.nativeEnum(EventTemplateScope);

export const ZListEventTemplatesInput = z.object({
  teamId: z.number().int().optional(),
  organizationId: z.number().int().optional(),
  cursor: z.number().int().optional(),
  limit: z.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export const ZGetEventTemplateInput = z.object({
  id: z.number().int(),
});

export const ZCreateEventTemplateInput = z
  .object({
    title: z.string().trim().min(1).max(255),
    description: templateTextField,
    instructions: templateTextField,
    attendeeMessaging: templateTextField,
    length: z.number().int().min(1).max(1440).default(30),
    locations: eventTypeLocations.optional(),
    scope: ZEventTemplateScope,
    teamId: z.number().int().optional(),
    organizationId: z.number().int().optional(),
    sharedTeamIds: z.array(z.number().int()).optional(),
  })
  .strict();

export const ZUpdateEventTemplateInput = z
  .object({
    id: z.number().int(),
    title: z.string().trim().min(1).max(255).optional(),
    description: templateTextField,
    instructions: templateTextField,
    attendeeMessaging: templateTextField,
    length: z.number().int().min(1).max(1440).optional(),
    locations: eventTypeLocations.optional().nullable(),
    scope: ZEventTemplateScope.optional(),
    teamId: z.number().int().optional().nullable(),
    organizationId: z.number().int().optional().nullable(),
    sharedTeamIds: z.array(z.number().int()).optional(),
  })
  .strict();

export const ZDeleteEventTemplateInput = z.object({
  id: z.number().int(),
});

export const ZApplyEventTemplateInput = z
  .object({
    templateId: z.number().int(),
    title: z.string().trim().min(1).max(255),
    slug: z.string().trim().min(1),
    teamId: z.number().int().optional(),
    schedulingType: z.nativeEnum(SchedulingType).optional(),
  })
  .strict();

export type TListEventTemplatesInput = z.infer<typeof ZListEventTemplatesInput>;
export type TCreateEventTemplateInput = z.infer<typeof ZCreateEventTemplateInput>;
export type TUpdateEventTemplateInput = z.infer<typeof ZUpdateEventTemplateInput>;
export type TApplyEventTemplateInput = z.infer<typeof ZApplyEventTemplateInput>;
