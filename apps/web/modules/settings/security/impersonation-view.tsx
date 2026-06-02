"use client";

import { getRecentImpersonations } from "@calcom/lib/recentImpersonations";
import { useImpersonation } from "@calcom/web/lib/hooks/useImpersonation";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import { SettingsToggle } from "@calcom/ui/components/form";
import { SkeletonContainer, SkeletonText } from "@calcom/ui/components/skeleton";
import { showToast } from "@calcom/ui/components/toast";
import { Button } from "@calcom/ui/components/button";
import { TextField } from "@calcom/ui/components/form";
import { useSession } from "next-auth/react";
import { useState } from "react";

const SkeletonLoader = () => (
  <SkeletonContainer>
    <div className="mb-8 mt-6 stack-y-6">
      <SkeletonText className="h-8 w-full" />
      <SkeletonText className="h-8 w-full" />
    </div>
  </SkeletonContainer>
);

const ImpersonationView = () => {
  const { t } = useLocale();
  const { data: session } = useSession();
  const utils = trpc.useUtils();
  const { startImpersonating, isStarting } = useImpersonation();
  const [username, setUsername] = useState("");

  const isSystemAdmin = session?.user.role === "ADMIN";
  const { data: settings, isPending } = trpc.viewer.impersonation.getSettings.useQuery();

  const updateSettingsMutation = trpc.viewer.impersonation.updateSettings.useMutation({
    onSuccess: () => {
      utils.viewer.impersonation.getSettings.invalidate();
      showToast(t("settings_updated_successfully"), "success");
    },
    onError: () => {
      showToast(t("something_went_wrong"), "error");
    },
  });

  if (isPending) {
    return <SkeletonLoader />;
  }

  const recentImpersonations = getRecentImpersonations();

  const handleQuickImpersonate = async (targetUsername: string) => {
    try {
      await startImpersonating({ username: targetUsername });
    } catch (error) {
      showToast(error instanceof Error ? error.message : t("something_went_wrong"), "error");
    }
  };

  const handleAdminImpersonate = async () => {
    if (!username.trim()) return;

    try {
      await startImpersonating({ username: username.trim() });
    } catch (error) {
      showToast(error instanceof Error ? error.message : t("something_went_wrong"), "error");
    }
  };

  return (
    <div className="stack-y-6">
      <SettingsToggle
        toggleSwitchAtTheEnd
        title={t("user_impersonation_heading")}
        description={t("user_impersonation_description")}
        checked={!settings?.disableImpersonation}
        onCheckedChange={(enabled) =>
          updateSettingsMutation.mutate({ disableImpersonation: !enabled })
        }
        disabled={updateSettingsMutation.isPending}
      />

      {isSystemAdmin && (
        <div className="border-subtle rounded-lg border p-4">
          <h3 className="text-emphasis font-medium">{t("quick_impersonate")}</h3>
          <p className="text-subtle mb-4 text-sm">{t("impersonate_user_tip")}</p>
          <div className="flex gap-2">
            <TextField
              label={t("username")}
              placeholder={t("username")}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              containerClassName="flex-1"
            />
            <Button
              className="mt-6"
              loading={isStarting}
              disabled={!username.trim()}
              onClick={handleAdminImpersonate}>
              {t("impersonate")}
            </Button>
          </div>

          <div className="mt-6">
            <h4 className="text-emphasis mb-2 text-sm font-medium">{t("recent_impersonations")}</h4>
            {recentImpersonations.length === 0 ? (
              <p className="text-subtle text-sm">{t("no_recent_impersonations")}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {recentImpersonations.map((item) => (
                  <Button
                    key={item.username}
                    color="secondary"
                    size="sm"
                    loading={isStarting}
                    onClick={() => handleQuickImpersonate(item.username)}>
                    {item.username}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImpersonationView;
