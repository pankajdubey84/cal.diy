"use client";

import dayjs from "@calcom/dayjs";
import { downloadAsCsv } from "@calcom/lib/csvUtils";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import useMeQuery from "@calcom/trpc/react/hooks/useMeQuery";
import { Button } from "@calcom/ui/components/button";
import { DateRangePicker, Label, TextField } from "@calcom/ui/components/form";
import { hideProgressToast, showProgressToast, showToast } from "@calcom/ui/components/toast";
import { useMemo, useState } from "react";

type AuditExportRecord = RouterOutputs["viewer"]["audit"]["exportOrganization"]["records"][number];
type TranslationFunction = (key: string) => string;

const BATCH_SIZE = 100;
const DEFAULT_RANGE_DAYS = 30;

function transformAuditRecordToCsv(record: AuditExportRecord, t: TranslationFunction) {
  return {
    [t("audit_export_id")]: record.id,
    [t("booking_uid")]: record.bookingUid,
    [t("audit_export_action")]: record.action,
    [t("audit_export_type")]: record.type,
    [t("audit_export_timestamp")]: record.timestamp,
    [t("audit_export_source")]: record.source,
    [t("audit_export_operation_id")]: record.operationId,
    [t("audit_export_actor_id")]: record.actorId,
    [t("audit_export_actor_type")]: record.actorType,
    [t("audit_export_actor_name")]: record.actorName,
    [t("audit_export_actor_email")]: record.actorEmail,
    [t("audit_export_actor_user_uuid")]: record.actorUserUuid,
    [t("audit_export_impersonated_by")]: record.impersonatedBy,
    [t("audit_export_data")]: record.data,
    [t("audit_export_context")]: record.context,
  };
}

export function OrganizationAuditExportView() {
  const { t } = useLocale();
  const { data: user, isPending: isUserPending } = useMeQuery();
  const utils = trpc.useUtils();
  const [isDownloading, setIsDownloading] = useState(false);
  const [bookingUidFilter, setBookingUidFilter] = useState("");
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date }>(() => ({
    from: dayjs().subtract(DEFAULT_RANGE_DAYS, "day").startOf("day").toDate(),
    to: dayjs().endOf("day").toDate(),
  }));

  const isOrgAdmin = Boolean(user?.organization?.isOrgAdmin);

  const dateRangeError = useMemo(() => {
    if (!dateRange.from || !dateRange.to) {
      return t("audit_export_date_range_required");
    }
    if (dayjs(dateRange.to).isBefore(dayjs(dateRange.from))) {
      return t("audit_export_invalid_date_range");
    }
    if (dayjs(dateRange.to).diff(dayjs(dateRange.from), "day") > 365) {
      return t("audit_export_date_range_too_large");
    }
    return null;
  }, [dateRange.from, dateRange.to, t]);

  if (isUserPending) {
    return null;
  }

  if (!user?.organizationId || !isOrgAdmin) {
    return (
      <p className="text-subtle text-sm">{t("audit_export_organization_admin_required")}</p>
    );
  }

  const fetchBatch = async (offset: number) => {
    if (!dateRange.from || !dateRange.to) {
      throw new Error(t("audit_export_date_range_required"));
    }

    return utils.viewer.audit.exportOrganization.fetch({
      afterTimestamp: dayjs(dateRange.from).startOf("day").toISOString(),
      beforeTimestamp: dayjs(dateRange.to).endOf("day").toISOString(),
      limit: BATCH_SIZE,
      offset,
      bookingUid: bookingUidFilter.trim() || undefined,
    });
  };

  const handleDownload = async () => {
    if (dateRangeError) {
      showToast(dateRangeError, "error");
      return;
    }

    try {
      setIsDownloading(true);
      showProgressToast(0);

      const firstBatch = await fetchBatch(0);
      let allRecords = firstBatch.records;
      const totalCount = firstBatch.totalCount;

      while (allRecords.length < totalCount) {
        const offset = allRecords.length;
        const batch = await fetchBatch(offset);
        if (batch.records.length === 0) break;
        allRecords = [...allRecords, ...batch.records];

        const currentProgress = Math.min(Math.round((allRecords.length / totalCount) * 100), 99);
        showProgressToast(currentProgress);
      }

      showProgressToast(100);

      if (!allRecords.length) {
        showToast(t("no_audit_logs_found"), "warning");
        return;
      }

      const csvData = allRecords.map((record) => transformAuditRecordToCsv(record, t));
      const orgName = user.organization?.name ?? "organization";
      const filename = `${orgName.replace(/\s+/g, "-").toLowerCase()}-audit-export-${dayjs().format("YYYY-MM-DD")}.csv`;
      downloadAsCsv(csvData, filename);
    } catch {
      showToast(t("unexpected_error_try_again"), "error");
    } finally {
      setIsDownloading(false);
      hideProgressToast();
    }
  };

  return (
    <div className="border-subtle space-y-6 rounded-lg border p-6">
      <div>
        <h3 className="text-emphasis text-base font-semibold">{t("audit_export_title")}</h3>
        <p className="text-subtle mt-1 text-sm">{t("audit_export_description")}</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label>{t("date_range")}</Label>
          <DateRangePicker
            dates={{
              startDate: dateRange.from,
              endDate: dateRange.to,
            }}
            allowPastDates
            onDatesChange={({ startDate, endDate }) => {
              setDateRange({ from: startDate, to: endDate });
            }}
          />
          {dateRangeError && <p className="text-error text-sm">{dateRangeError}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="bookingUidFilter">{t("booking_uid")}</Label>
          <TextField
            id="bookingUidFilter"
            value={bookingUidFilter}
            onChange={(event) => setBookingUidFilter(event.target.value)}
            placeholder={t("audit_export_booking_uid_filter_placeholder")}
          />
        </div>
      </div>

      <Button
        color="primary"
        StartIcon="download"
        loading={isDownloading}
        disabled={Boolean(dateRangeError)}
        onClick={handleDownload}>
        {t("audit_export_download_csv")}
      </Button>
    </div>
  );
}
