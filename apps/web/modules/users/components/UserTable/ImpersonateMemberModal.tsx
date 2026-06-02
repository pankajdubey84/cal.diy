"use client";

import { addRecentImpersonation } from "@calcom/lib/recentImpersonations";
import { useImpersonation } from "@calcom/web/lib/hooks/useImpersonation";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { ConfirmationDialogContent, Dialog } from "@calcom/ui/components/dialog";
import { showToast } from "@calcom/ui/components/toast";
import type { UserTableAction, UserTableState } from "./types";

type ImpersonateMemberModalProps = {
  state: UserTableState;
  dispatch: React.Dispatch<UserTableAction>;
  organizationId?: number;
  teamId?: number;
};

export function ImpersonateMemberModal({
  state,
  dispatch,
  organizationId,
  teamId,
}: ImpersonateMemberModalProps) {
  const { t } = useLocale();
  const { startImpersonating, isStarting } = useImpersonation();
  const user = state.impersonateMember.user;

  const closeModal = () => dispatch({ type: "CLOSE_MODAL" });

  const handleConfirm = async () => {
    if (!user) return;

    try {
      await startImpersonating({
        userId: user.id,
        organizationId,
        teamId,
      });

      if (user.username) {
        addRecentImpersonation(user.username);
      }

      closeModal();
    } catch (error) {
      showToast(error instanceof Error ? error.message : t("something_went_wrong"), "error");
    }
  };

  return (
    <Dialog open={state.impersonateMember.showModal} onOpenChange={(open) => !open && closeModal()}>
      <ConfirmationDialogContent
        title={t("impersonate")}
        confirmBtnText={t("impersonate")}
        cancelBtnText={t("cancel")}
        isLoading={isStarting}
        onConfirm={handleConfirm}>
        <p>{t("impersonation_user_tip")}</p>
        <p className="text-subtle mt-2 text-sm">{t("impersonate_user_tip")}</p>
      </ConfirmationDialogContent>
    </Dialog>
  );
}
