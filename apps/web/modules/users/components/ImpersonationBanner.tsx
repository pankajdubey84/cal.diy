"use client";

import { useImpersonation } from "@calcom/web/lib/hooks/useImpersonation";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { SessionContextValue } from "next-auth/react";
import { TopBanner } from "@calcom/ui/components/top-banner";

export type ImpersonationBannerProps = { data: SessionContextValue["data"] };

function ImpersonationBanner({ data }: ImpersonationBannerProps) {
  const { t } = useLocale();
  const { stopImpersonating, isStopping } = useImpersonation();

  if (!data?.user.impersonatedBy) {
    return null;
  }

  const username = data.user.orgAwareUsername ?? data.user.username ?? data.user.email;

  return (
    <TopBanner
      text={t("impersonating_user_warning", { user: username })}
      variant="warning"
      actions={
        <button
          type="button"
          className="border-b border-b-black disabled:opacity-50"
          disabled={isStopping}
          onClick={() => stopImpersonating()}>
          {t("impersonating_stop_instructions")}
        </button>
      }
    />
  );
}

export default ImpersonationBanner;
