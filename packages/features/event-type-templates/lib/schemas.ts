import { EventTypeTemplateScope } from "@calcom/prisma/enums";
import { z } from "zod";

export const attendeeMessagingSchema = z
  .object({
    confirmation: z.string().optional(),
    reminder: z.string().optional(),
    cancellation: z.string().optional(),
  })
  .optional();

export type AttendeeMessaging = z.infer<typeof attendeeMessagingSchema>;

export const ZEventTypeTemplateBaseSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().optional().nullable(),
  instructions: z.string().optional().nullable(),
  attendeeMessaging: attendeeMessagingSchema,
  length: z.number().int().min(1).default(30),
  locations: z.array(z.record(z.unknown())).optional().nullable(),
  metadata: z.record(z.unknown()).optional().nullable(),
  scope: z.nativeEnum(EventTypeTemplateScope),
  teamId: z.number().int().optional().nullable(),
  organizationId: z.number().int().optional().nullable(),
});

export const ZEventTypeTemplateCreateSchema = ZEventTypeTemplateBaseSchema.refine(
  (data) => {
    if (data.scope === EventTypeTemplateScope.TEAM) return !!data.teamId;
    if (data.scope === EventTypeTemplateScope.ORGANIZATION) return !!data.organizationId;
    if (data.scope === EventTypeTemplateScope.USER) return !data.teamId && !data.organizationId;
    return true;
  },
  { message: "Invalid scope and team/organization combination" }
);

export const ZEventTypeTemplateUpdateSchema = ZEventTypeTemplateBaseSchema.partial().extend({
  id: z.number().int(),
});

export const ZEventTypeTemplateListSchema = z.object({
  teamId: z.number().int().optional().nullable(),
  organizationId: z.number().int().optional().nullable(),
  scope: z.nativeEnum(EventTypeTemplateScope).optional(),
});

export const ZEventTypeTemplateGetSchema = z.object({
  id: z.number().int(),
});

export const ZEventTypeTemplateDeleteSchema = z.object({
  id: z.number().int(),
});

export const ZEventTypeTemplateApplySchema = z.object({
  templateId: z.number().int(),
  eventTypeId: z.number().int(),
});

export type TEventTypeTemplateCreate = z.infer<typeof ZEventTypeTemplateCreateSchema>;
export type TEventTypeTemplateUpdate = z.infer<typeof ZEventTypeTemplateUpdateSchema>;
export type TEventTypeTemplateList = z.infer<typeof ZEventTypeTemplateListSchema>;
export type TEventTypeTemplateGet = z.infer<typeof ZEventTypeTemplateGetSchema>;
export type TEventTypeTemplateDelete = z.infer<typeof ZEventTypeTemplateDeleteSchema>;
export type TEventTypeTemplateApply = z.infer<typeof ZEventTypeTemplateApplySchema>;
