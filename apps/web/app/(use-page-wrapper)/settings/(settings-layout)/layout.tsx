import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { getUserSession } from "@calcom/features/auth/lib/userFromSessionUtils";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { SettingsLayoutProps } from "./SettingsLayoutAppDirClient";
import SettingsLayoutAppDirClient from "./SettingsLayoutAppDirClient";

export default async function SettingsLayoutAppDir(props: SettingsLayoutProps) {
  const legacyRequest = buildLegacyRequest(await headers(), await cookies());
  const session = await getServerSession({ req: legacyRequest });
  const userId = session?.user?.id;
  if (!userId) {
    return redirect("/auth/login");
  }

  const { user } = await getUserSession({ req: legacyRequest, session });
  const isOrgAdmin = Boolean(user?.organization?.isOrgAdmin);

  return (
    <SettingsLayoutAppDirClient
      {...props}
      teamFeatures={{}}
      permissions={{
        canViewRoles: isOrgAdmin,
        canViewOrganizationBilling: isOrgAdmin,
        canUpdateOrganization: isOrgAdmin,
        canViewAttributes: isOrgAdmin,
      }}
    />
  );
}
