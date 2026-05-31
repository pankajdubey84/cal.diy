"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import {
  addRecentImpersonation,
  clearRecentImpersonations,
  getRecentImpersonations,
} from "@calcom/lib/recentImpersonations";
import { trpc } from "@calcom/trpc/react";
import { useImpersonation } from "@calcom/web/lib/hooks/useImpersonation";
import { Button } from "@calcom/ui/components/button";
import { SettingsToggle } from "@calcom/ui/components/form";
import { TextField } from "@calcom/ui/components/form";
import { showToast } from "@calcom/ui/components/toast";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

export default function ImpersonationViewWrapper() {
  const { data: session } = useSession();
  const { t } = useLocale();
  const utils = trpc.useUtils();
  const { startImpersonation, isLoading } = useImpersonation();
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [recentImpersonations, setRecentImpersonations] = useState(getRecentImpersonations());

  const { data: settings } = trpc.viewer.impersonation.getSettings.useQuery(undefined, {
    enabled: !!session?.user && !session.user.impersonatedBy,
  });

  const updateSettingsMutation = trpc.viewer.impersonation.updateSettings.useMutation({
    onSuccess: () => {
      utils.viewer.impersonation.getSettings.invalidate();
      showToast(t("settings_updated_successfully"), "success");
    },
  });

  useEffect(() => {
    setRecentImpersonations(getRecentImpersonations());
  }, []);

  const isAdmin = session?.user.role === "ADMIN";
  const isImpersonating = !!session?.user.impersonatedBy;

  return (
    <div className="border-subtle stack-y-6 border-x px-4 py-8 sm:px-6">
      <div className="stack-y-2">
        <h2 className="text-emphasis text-base font-semibold">{t("user_impersonation_heading")}</h2>
        <p className="text-subtle text-sm">{t("user_impersonation_description")}</p>
      </div>

      {!isImpersonating && (
        <SettingsToggle
          title={t("impersonation")}
          description={t("team_impersonation_description")}
          checked={!(settings?.disableImpersonation ?? false)}
          onCheckedChange={(checked) => {
            updateSettingsMutation.mutate({ disableImpersonation: !checked });
          }}
          disabled={updateSettingsMutation.isPending}
        />
      )}

      {isAdmin && !isImpersonating && (
        <div className="stack-y-4 border-subtle border-t pt-6">
          <div>
            <h3 className="text-emphasis text-sm font-medium">{t("quick_impersonate")}</h3>
            <p className="text-subtle mt-1 text-sm">{t("impersonation_user_tip")}</p>
          </div>

          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!usernameOrEmail.trim()) return;
              const success = await startImpersonation({ usernameOrEmail: usernameOrEmail.trim() });
              if (success) {
                setUsernameOrEmail("");
                setRecentImpersonations(getRecentImpersonations());
              }
            }}>
            <TextField
              containerClassName="w-full sm:flex-1"
              label={t("username")}
              placeholder="username or email"
              value={usernameOrEmail}
              onChange={(event) => setUsernameOrEmail(event.target.value)}
            />
            <Button type="submit" loading={isLoading}>
              {t("impersonate")}
            </Button>
          </form>

          <div className="stack-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-emphasis text-sm font-medium">{t("recent_impersonations")}</h4>
              {recentImpersonations.length > 0 && (
                <Button
                  color="minimal"
                  size="sm"
                  onClick={() => {
                    clearRecentImpersonations();
                    setRecentImpersonations([]);
                  }}>
                  {t("clear_filters")}
                </Button>
              )}
            </div>
            {recentImpersonations.length === 0 ? (
              <p className="text-subtle text-sm">{t("no_recent_impersonations")}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {recentImpersonations.map((item) => (
                  <Button
                    key={item.username}
                    color="secondary"
                    size="sm"
                    loading={isLoading}
                    onClick={async () => {
                      const success = await startImpersonation({ usernameOrEmail: item.username });
                      if (success) {
                        addRecentImpersonation(item.username);
                        setRecentImpersonations(getRecentImpersonations());
                      }
                    }}>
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
}
