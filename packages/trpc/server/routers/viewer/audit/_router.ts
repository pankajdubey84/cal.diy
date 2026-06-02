import { createOrgPbacProcedure } from "../../../procedures/pbacProcedures";
import { router } from "../../../trpc";
import { ZExportOrganizationAuditLogsInputSchema } from "./exportOrganization.schema";

export const auditRouter = router({
  exportOrganization: createOrgPbacProcedure("booking.readOrgAuditLogs")
    .input(ZExportOrganizationAuditLogsInputSchema)
    .query(async ({ ctx, input }) => {
      const { exportOrganizationAuditLogsHandler } = await import("./exportOrganization.handler");

      return exportOrganizationAuditLogsHandler({
        ctx,
        input,
      });
    }),
});
