import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import { _generateMetadata } from "app/_utils";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactElement } from "react";

import { EventTemplatesWrapper } from "./EventTemplatesWrapper";

const Page = async (): Promise<ReactElement> => {
  const _headers = await headers();
  const _cookies = await cookies();

  const session = await getServerSession({
    req: buildLegacyRequest(_headers, _cookies),
  });
  if (!session?.user?.id) {
    return redirect("/auth/login");
  }

  return <EventTemplatesWrapper />;
};

export const generateMetadata = async (): Promise<ReturnType<typeof _generateMetadata>> =>
  await _generateMetadata(
    (t) => t("event_templates_page_title"),
    (t) => t("event_templates_page_subtitle"),
    undefined,
    undefined,
    "/event-types/templates"
  );

export default Page;
