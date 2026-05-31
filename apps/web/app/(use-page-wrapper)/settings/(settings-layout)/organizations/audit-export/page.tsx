import { _generateMetadata } from "app/_utils";

import OrganizationAuditExportView from "~/settings/organizations/audit-export-view";

export const generateMetadata = async () =>
  await _generateMetadata(
    (t) => t("audit_export_title"),
    (t) => t("audit_export_description"),
    undefined,
    undefined,
    "/settings/organizations/audit-export"
  );

const Page = () => {
  return <OrganizationAuditExportView />;
};

export default Page;
