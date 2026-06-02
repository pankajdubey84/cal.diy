import { z } from "zod";

export const ZExportOrganizationAuditLogsInputSchema = z
  .object({
    afterTimestamp: z.string().datetime(),
    beforeTimestamp: z.string().datetime(),
    limit: z.number().int().min(1).max(100).default(50),
    offset: z.number().int().min(0).default(0),
    bookingUid: z.string().trim().min(1).optional(),
  })
  .strict();

export type TExportOrganizationAuditLogsInputSchema = z.infer<
  typeof ZExportOrganizationAuditLogsInputSchema
>;
