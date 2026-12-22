import React, { useEffect } from "react";
import { useTranslation } from "react-utilities";
import { SettingsInfoRow } from "@rbx/account-settings-entry-points/settingsComponents";
import useSetPasswordModal from "../../../common/hooks/modals/useSetPasswordModal";
import accountInfoTranslationConstants from "../../constants/contentConstants/accountInfoTranslationConstants";
import { passwordPlaceholder } from "../../constants/passwordConstants";
import { shouldDisplayInitialModal, initialModalQueryparam } from "../../utils/hybridViewUtils";

export const PasswordSetting = (): JSX.Element => {
  const { translate } = useTranslation();

  const [setPasswordModals, setPasswordModalService] = useSetPasswordModal();

  // Check for changepassword query to open change password modal automatically
  useEffect(() => {
    const displayChangePasswordModal = shouldDisplayInitialModal(
      initialModalQueryparam.changePassword,
    );
    if (displayChangePasswordModal) {
      setPasswordModalService.open();
    }
  }, [setPasswordModalService]);

  return (
    <React.Fragment>
      {setPasswordModals}
      <SettingsInfoRow
        idPrefix="account-info-password"
        label={translate(accountInfoTranslationConstants.changePassword.passwordLabel)}
        value={passwordPlaceholder}
        actions={[
          {
            label: translate(accountInfoTranslationConstants.changePassword.changePasswordHeading),
            icon: "icon-regular-pencil-square",
            onClick: setPasswordModalService.open,
          },
        ]}
      />
    </React.Fragment>
  );
};

export default PasswordSetting;
