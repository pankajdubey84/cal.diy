import SettingsHeader from "@calcom/features/settings/appDir/SettingsHeader";
import { getUserSession } from "@calcom/features/auth/lib/userFromSessionUtils";
import { _generateMetadata, getTranslate } from "app/_utils";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { OrganizationAuditExportView } from "~/settings/organizations/audit-export-view";

export const generateMetadata = async () =>
  await _generateMetadata(
    (t) => t("privacy_and_security"),
    (t) => t("audit_export_page_description"),
    undefined,
    undefined,
    "/settings/organizations/privacy"
  );

const Page = async () => {
  const t = await getTranslate();
  const { user } = await getUserSession({
    req: buildLegacyRequest(await headers(), await cookies()),
  });

  if (!user) {
    redirect("/auth/login?callbackUrl=/settings/organizations/privacy");
  }

  if (!user.organization?.isOrgAdmin) {
    redirect("/settings/my-account/profile");
  }

  return (
    <SettingsHeader title={t("privacy_and_security")} description={t("audit_export_page_description")}>
      <OrganizationAuditExportView />
    </SettingsHeader>
  );
};

export default Page;
