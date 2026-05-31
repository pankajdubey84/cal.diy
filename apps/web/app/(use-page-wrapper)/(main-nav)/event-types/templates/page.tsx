import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import { _generateMetadata } from "app/_utils";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import EventTypeTemplatesView from "~/event-type-templates/views/event-type-templates-view";

export const generateMetadata = async () =>
  await _generateMetadata(
    (t) => t("event_type_templates"),
    (t) => t("event_type_templates_description"),
    undefined,
    undefined,
    "/event-types/templates"
  );

const Page = async () => {
  const session = await getServerSession({
    req: buildLegacyRequest(await headers(), await cookies()),
  });

  if (!session?.user?.id) {
    return redirect("/auth/login");
  }

  return <EventTypeTemplatesView />;
};

export default Page;
