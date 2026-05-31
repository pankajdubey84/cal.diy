import { getOrganizationAuditExportService } from "@calcom/features/booking-audit/di/OrganizationAuditExportService.container";
import type { OrganizationAuditExportRecord } from "@calcom/features/booking-audit/lib/service/OrganizationAuditExportService";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";
import type { TExportOrganizationAuditLogsInputSchema } from "./exportOrganizationAuditLogs.schema";

type ExportOrganizationAuditLogsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
  };
  input: TExportOrganizationAuditLogsInputSchema;
};

export const exportOrganizationAuditLogsHandler = async ({
  ctx,
  input,
}: ExportOrganizationAuditLogsOptions): Promise<{
  records: OrganizationAuditExportRecord[];
  totalCount: number;
}> => {
  const organizationId = ctx.user.organizationId;

  if (!organizationId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "You must be part of an organization to export audit logs.",
    });
  }

  if (!ctx.user.organization?.isOrgAdmin) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only organization administrators can export audit logs.",
    });
  }

  const fromDate = new Date(input.fromDate);
  const toDate = new Date(input.toDate);

  if (fromDate > toDate) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "The start date must be before the end date.",
    });
  }

  const exportService = getOrganizationAuditExportService();

  return exportService.exportAuditLogs({
    organizationId,
    fromDate,
    toDate,
    actions: input.actions,
    limit: input.limit,
    offset: input.offset,
  });
};
