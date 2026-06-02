"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { ReactElement } from "react";

import { ShellMainAppDir } from "../../ShellMainAppDir";
import { EventTemplatesView } from "~/event-templates/event-templates-view";

export function EventTemplatesWrapper(): ReactElement {
  const { t } = useLocale();

  return (
    <ShellMainAppDir
      heading={t("event_templates_page_title")}
      subtitle={t("event_templates_page_subtitle")}>
      <EventTemplatesView />
    </ShellMainAppDir>
  );
}
