import { Dialog } from "@calcom/features/components/controlled-dialog";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { useImpersonation } from "@calcom/web/lib/hooks/useImpersonation";
import { ConfirmationDialogContent } from "@calcom/ui/components/dialog";
import type { Dispatch } from "react";
import type { UserTableAction, UserTableState } from "./types";

export function ImpersonateMemberModal({
  state,
  dispatch,
}: {
  state: UserTableState;
  dispatch: Dispatch<UserTableAction>;
}) {
  const { t } = useLocale();
  const { startImpersonation, isLoading } = useImpersonation();
  const targetUser = state.impersonateMember.user;

  return (
    <Dialog
      open={state.impersonateMember.showModal}
      onOpenChange={(open) =>
        !open &&
        dispatch({
          type: "CLOSE_MODAL",
        })
      }>
      <ConfirmationDialogContent
        title={t("impersonate")}
        confirmBtnText={t("impersonate")}
        isPending={isLoading}
        onConfirm={async () => {
          if (!targetUser?.id) return;
          const success = await startImpersonation({ userId: targetUser.id });
          if (success) {
            dispatch({ type: "CLOSE_MODAL" });
          }
        }}>
        <p>{t("impersonation_user_tip")}</p>
        {targetUser && (
          <p className="text-subtle mt-2 text-sm">
            {targetUser.name || targetUser.username} ({targetUser.email})
          </p>
        )}
      </ConfirmationDialogContent>
    </Dialog>
  );
}
