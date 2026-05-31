import { authedOrgAdminProcedure } from "../../../procedures/authedProcedure";
import { router } from "../../../trpc";
import { ZExportOrganizationAuditLogsInputSchema } from "./exportOrganizationAuditLogs.schema";

export const auditLogsRouter = router({
  exportOrganizationAuditLogs: authedOrgAdminProcedure
    .input(ZExportOrganizationAuditLogsInputSchema)
    .query(async ({ ctx, input }) => {
      const { exportOrganizationAuditLogsHandler } = await import(
        "./exportOrganizationAuditLogs.handler"
      );

      return exportOrganizationAuditLogsHandler({ ctx, input });
    }),
});
