import { z } from "zod";

export const ZImpersonationStartInputSchema = z
  .object({
    userId: z.number().int().positive().optional(),
    username: z.string().trim().min(1).optional(),
    organizationId: z.number().int().positive().optional(),
    teamId: z.number().int().positive().optional(),
  })
  .refine((data) => data.userId !== undefined || data.username !== undefined, {
    message: "userId or username is required",
  });

export type TImpersonationStartInputSchema = z.infer<typeof ZImpersonationStartInputSchema>;

export const ZImpersonationUpdateSettingsInputSchema = z.object({
  disableImpersonation: z.boolean(),
});

export type TImpersonationUpdateSettingsInputSchema = z.infer<typeof ZImpersonationUpdateSettingsInputSchema>;
