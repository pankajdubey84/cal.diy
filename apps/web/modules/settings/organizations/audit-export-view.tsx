"use client";

import dayjs from "@calcom/dayjs";
import SettingsHeader from "@calcom/features/settings/appDir/SettingsHeader";
import { downloadAsCsv } from "@calcom/lib/csvUtils";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import useMeQuery from "@calcom/trpc/react/hooks/useMeQuery";
import { Button } from "@calcom/ui/components/button";
import { DateRangePicker } from "@calcom/ui/components/form";
import { hideProgressToast, showProgressToast, showToast } from "@calcom/ui/components/toast";
import { useState } from "react";

type AuditExportRecord = RouterOutputs["viewer"]["auditLogs"]["exportOrganizationAuditLogs"]["records"][number];

const BATCH_SIZE = 100;

const defaultDateRange = () => ({
  startDate: dayjs().subtract(30, "day").startOf("day").toDate(),
  endDate: dayjs().endOf("day").toDate(),
});

function transformRecordToCsv(record: AuditExportRecord, t: (key: string) => string) {
  return {
    [t("audit_export_id")]: record.id,
    [t("booking_uid")]: record.bookingUid,
    [t("title")]: record.bookingTitle ?? "",
    [t("audit_export_booking_owner_email")]: record.bookingOwnerEmail ?? "",
    [t("audit_export_timestamp")]: record.timestamp,
    [t("audit_export_created_at")]: record.createdAt,
    [t("audit_export_type")]: record.type,
    [t("audit_export_action")]: record.action,
    [t("audit_export_source")]: record.source,
    [t("audit_export_operation_id")]: record.operationId,
    [t("audit_export_actor_id")]: record.actorId,
    [t("audit_export_actor_type")]: record.actorType,
    [t("audit_export_actor_name")]: record.actorName ?? "",
    [t("audit_export_actor_email")]: record.actorEmail ?? "",
    [t("audit_export_actor_phone")]: record.actorPhone ?? "",
    [t("audit_export_impersonated_by")]: record.impersonatedByUserUuid ?? "",
    [t("audit_export_data")]: record.data ?? "",
    [t("audit_export_context")]: record.context ?? "",
  };
}

export default function OrganizationAuditExportView() {
  const { t } = useLocale();
  const { data: user, isPending: isUserPending } = useMeQuery();
  const utils = trpc.useUtils();
  const [dateRange, setDateRange] = useState(defaultDateRange);
  const [isDownloading, setIsDownloading] = useState(false);

  const isOrgAdmin = Boolean(user?.organization?.isOrgAdmin);

  if (isUserPending) {
    return null;
  }

  if (!isOrgAdmin) {
    return (
      <SettingsHeader
        title={t("audit_export_title")}
        description={t("audit_export_description")}
        borderInShellHeader>
        <div className="border-subtle rounded-b-lg border border-t-0 px-4 py-6 sm:px-6">
          <p className="text-default text-sm">{t("audit_export_admin_only")}</p>
        </div>
      </SettingsHeader>
    );
  }

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      showProgressToast(0);

      const fromDate = dayjs(dateRange.startDate).startOf("day").toISOString();
      const toDate = dayjs(dateRange.endDate).endOf("day").toISOString();

      const firstBatch = await utils.viewer.auditLogs.exportOrganizationAuditLogs.fetch({
        fromDate,
        toDate,
        limit: BATCH_SIZE,
        offset: 0,
      });

      let allRecords = firstBatch.records;
      const totalCount = firstBatch.totalCount;

      while (allRecords.length < totalCount) {
        const batch = await utils.viewer.auditLogs.exportOrganizationAuditLogs.fetch({
          fromDate,
          toDate,
          limit: BATCH_SIZE,
          offset: allRecords.length,
        });

        if (batch.records.length === 0) {
          break;
        }

        allRecords = [...allRecords, ...batch.records];
        const currentProgress = Math.min(Math.round((allRecords.length / totalCount) * 100), 99);
        showProgressToast(currentProgress);
      }

      showProgressToast(100);

      if (allRecords.length === 0) {
        showToast(t("no_audit_logs_found"), "warning");
        return;
      }

      const csvData = allRecords.map((record) => transformRecordToCsv(record, t));
      const orgName = user?.organization?.slug ?? "organization";
      const filename = `${orgName}-audit-export-${dayjs(dateRange.startDate).format("YYYY-MM-DD")}-${dayjs(dateRange.endDate).format("YYYY-MM-DD")}.csv`;
      downloadAsCsv(csvData, filename);
    } catch {
      showToast(t("unexpected_error_try_again"), "error");
    } finally {
      setIsDownloading(false);
      hideProgressToast();
    }
  };

  return (
    <SettingsHeader
      title={t("audit_export_title")}
      description={t("audit_export_description")}
      borderInShellHeader
      CTA={
        <Button
          color="secondary"
          StartIcon="download"
          loading={isDownloading}
          onClick={handleDownload}
          data-testid="export-audit-logs-button">
          {t("audit_export_download")}
        </Button>
      }>
      <div className="border-subtle space-y-6 rounded-b-lg border border-t-0 px-4 py-6 sm:px-6">
        <div className="max-w-md space-y-2">
          <label className="text-emphasis text-sm font-medium">{t("audit_export_date_range")}</label>
          <DateRangePicker
            dates={{
              startDate: dateRange.startDate,
              endDate: dateRange.endDate,
            }}
            onDatesChange={({ startDate, endDate }) => {
              if (startDate && endDate) {
                setDateRange({ startDate, endDate });
              }
            }}
          />
        </div>
        <p className="text-subtle text-sm">{t("audit_export_help_text")}</p>
      </div>
    </SettingsHeader>
  );
}
