import SettingsHeader from "@calcom/features/settings/appDir/SettingsHeader";
import { _generateMetadata, getTranslate } from "app/_utils";

import ImpersonationViewWrapper from "~/settings/security/impersonation-view";

export const generateMetadata = async () =>
  await _generateMetadata(
    (t) => t("impersonation"),
    (t) => t("impersonation_description"),
    undefined,
    undefined,
    "/settings/security/impersonation"
  );

const Page = async () => {
  const t = await getTranslate();

  return (
    <SettingsHeader
      title={t("impersonation")}
      description={t("impersonation_description")}
      borderInShellHeader={true}>
      <ImpersonationViewWrapper />
    </SettingsHeader>
  );
};

export default Page;
