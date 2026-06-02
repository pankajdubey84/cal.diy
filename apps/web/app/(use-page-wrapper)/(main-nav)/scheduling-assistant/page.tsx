import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import type { PageProps } from "app/_types";
import { _generateMetadata, getTranslate } from "app/_utils";
import { ShellMainAppDir } from "app/(use-page-wrapper)/(main-nav)/ShellMainAppDir";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SchedulingAssistantPanel } from "~/scheduling-assistant/SchedulingAssistantPanel";

export const generateMetadata = async () => {
  return await _generateMetadata(
    (t) => t("scheduling_assistant_title"),
    (t) => t("scheduling_assistant_description"),
    undefined,
    undefined,
    "/scheduling-assistant"
  );
};

const Page = async (_props: PageProps) => {
  const t = await getTranslate();
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });

  if (!session?.user?.id) {
    return redirect("/auth/login");
  }

  return (
    <ShellMainAppDir
      heading={t("scheduling_assistant_title")}
      subtitle={t("scheduling_assistant_description")}>
      <SchedulingAssistantPanel />
    </ShellMainAppDir>
  );
};

export default Page;
