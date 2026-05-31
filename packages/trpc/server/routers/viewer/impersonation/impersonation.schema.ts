import { z } from "zod";

export const ZImpersonationStartSchema = z
  .object({
    userId: z.number().optional(),
    usernameOrEmail: z.string().optional(),
  })
  .refine((data) => data.userId || data.usernameOrEmail, {
    message: "Either userId or usernameOrEmail is required",
  });

export type TImpersonationStartSchema = z.infer<typeof ZImpersonationStartSchema>;

export const ZImpersonationSettingsSchema = z.object({
  disableImpersonation: z.boolean(),
});

export type TImpersonationSettingsSchema = z.infer<typeof ZImpersonationSettingsSchema>;
