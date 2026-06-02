import { getBookingAuditExportService } from "@calcom/features/booking-audit/di/BookingAuditExportService.container";
import { getTranslation } from "@calcom/i18n/server";
import { TRPCError } from "@trpc/server";

import type { TrpcSessionUser } from "../../../types";
import type { TExportOrganizationAuditLogsInputSchema } from "./exportOrganization.schema";

type ExportOrganizationAuditLogsOptions = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    organizationId: number;
  };
  input: TExportOrganizationAuditLogsInputSchema;
};

export const exportOrganizationAuditLogsHandler = async ({
  ctx,
  input,
}: ExportOrganizationAuditLogsOptions) => {
  const { user, organizationId } = ctx;
  const t = await getTranslation(user.locale ?? "en", "common");
  const exportService = getBookingAuditExportService();

  const afterTimestamp = new Date(input.afterTimestamp);
  const beforeTimestamp = new Date(input.beforeTimestamp);

  try {
    exportService.validateDateRange(afterTimestamp, beforeTimestamp);
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_DATE_RANGE") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: t("audit_export_invalid_date_range"),
      });
    }
    if (error instanceof Error && error.message === "DATE_RANGE_TOO_LARGE") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: t("audit_export_date_range_too_large"),
      });
    }
    throw error;
  }

  return exportService.exportOrganizationAuditLogs({
    organizationId,
    afterTimestamp,
    beforeTimestamp,
    limit: input.limit,
    offset: input.offset,
    bookingUid: input.bookingUid,
  });
};
