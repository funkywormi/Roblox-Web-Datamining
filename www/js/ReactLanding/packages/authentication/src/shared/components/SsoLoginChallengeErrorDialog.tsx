import React from "react";
import { Button, Dialog, DialogContent, DialogTitle } from "@rbx/foundation-ui";
import { useTranslations } from "@rbx/www-common/i18n";
import "../css/ssoLinkCandidatePicker.css";

type Props = { onClose: () => void };

/**
 * Shown when the SSO login challenge (an Enhanced Protection Program account's passkey) was taken
 * but the pending sign-in didn't finish. The pending sign-in is spent by then, so the only way on is
 * to sign in again.
 */
const SsoLoginChallengeErrorDialog = ({ onClose }: Props): React.JSX.Element => {
  const t = useTranslations("Authentication.Login");
  const tControls = useTranslations("CommonUI.Controls");
  return (
    <Dialog
      open
      onOpenChange={nextOpen => {
        if (!nextOpen) onClose();
      }}
      size="Medium"
      isModal
      hasCloseAffordance
      closeLabel={tControls("Action.Close")}
    >
      <DialogContent className="sso-link-candidate-exit-modal">
        <div className="sso-link-candidate-content">
          <DialogTitle>
            {t("Header.SomethingWentWrong", undefined, "Something went wrong")}
          </DialogTitle>
          <p>
            {t(
              "Response.SessionExpiredLoginAgain",
              undefined,
              "Your session has expired. Please login again.",
            )}
          </p>
          <div className="sso-link-candidate-actions">
            <Button variant="Emphasis" size="Medium" onClick={onClose}>
              {t("Action.Ok", undefined, "OK")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SsoLoginChallengeErrorDialog;
