import React from "react";
import { useTranslation } from "react-utilities";
import { Badge } from "@rbx/foundation-ui";
import {
  SettingsInfoRow,
  type SettingsInfoRowAction,
  type SettingsInfoRowBadge,
} from "@rbx/account-settings-entry-points/settingsComponents";
import accountInfoTranslationConstants from "../../constants/contentConstants/accountInfoTranslationConstants";
import useVerifyEmailModal from "../../../common/hooks/modals/useVerifyEmailModal";
import eventService from "../../services/eventServices/eventService";
import { eventConstants } from "../../constants/eventConstants";
import { useGetAccountInfoQuery } from "../../../apis/legacyAccountSettingsApi";
import { useGetSettingsMetadataQuery } from "../../../apis/userSettingsApi";
import { useGetEmailsQuery } from "../../../apis/accountSettingsApi";
import { useGetSettingsUiPolicyQuery } from "../../../apis/universalAppConfigurationApi";
import useSetEmailModal from "../../../common/hooks/modals/useSetEmailModal";

const useSelectEmailSettingProps = (): {
  isLoading: boolean;
  userOver13: boolean;
  verifiedEmail: string;
  pendingEmail: string;
  isEmailOnFile: boolean;
  hideEmailAddressChangeField: boolean;
} => {
  const { data: accountInfo, isLoading: accountInfoIsLoading } = useGetAccountInfoQuery();
  const { data: emails, isLoading: emailsIsLoading } = useGetEmailsQuery();
  const { data: settingsMetadata } = useGetSettingsMetadataQuery();
  const { data: settingsUiPolicy } = useGetSettingsUiPolicyQuery();

  return {
    isLoading: accountInfoIsLoading || emailsIsLoading,
    userOver13: Boolean(accountInfo?.UserAbove13),
    verifiedEmail: emails?.verifiedEmail ?? "",
    pendingEmail: emails?.pendingEmail ?? "",
    isEmailOnFile: Boolean(emails?.verifiedEmail || emails?.pendingEmail),
    hideEmailAddressChangeField:
      Boolean(settingsMetadata?.hideEmailAddressChangeField) &&
      !settingsUiPolicy?.parentEmailChangesEnabled,
  };
};

export const EmailSetting = (): JSX.Element => {
  const {
    isLoading,
    userOver13,
    verifiedEmail,
    pendingEmail,
    isEmailOnFile,
    hideEmailAddressChangeField,
  } = useSelectEmailSettingProps();

  const { translate } = useTranslation();

  const { email } = accountInfoTranslationConstants;

  const [verifyEmailModal, verifyEmailModalService] = useVerifyEmailModal();
  const [setEmailModalV2, setEmailModalServiceV2] = useSetEmailModal();

  const editEmailHandler = () => {
    if (isEmailOnFile) {
      eventService.btnClicked(eventConstants.changeEmailBtn);
    } else {
      eventService.btnClicked(eventConstants.addEmailBtn);
    }

    setEmailModalServiceV2.open();
  };

  const verifyEmailHandler = () => {
    verifyEmailModalService.open();
  };

  // As in the design, a pending email puts its badge beside the label and Verify before the edit
  // button. A verified email with a change pending shows the verified address as the value, so its
  // badge goes beside the label, and the pending address with its own badge under it.
  const value = verifiedEmail || pendingEmail || translate(email.noneLabel);
  const badges: SettingsInfoRowBadge[] = [];
  if (verifiedEmail) badges.push({ label: translate(email.verifiedLabel) });
  else if (pendingEmail) badges.push({ label: translate(email.verificationPendingLabel) });
  const description =
    verifiedEmail && pendingEmail ? (
      <span className="flex items-center gap-small">
        <span className="text-truncate-end">{pendingEmail}</span>
        <Badge label={translate(email.verificationPendingLabel)} variant="Neutral" shape="Box" />
      </span>
    ) : null;

  const editAction: SettingsInfoRowAction = {
    label: translate(isEmailOnFile ? email.updateLabel : email.addLabel),
    icon: "icon-regular-pencil-square",
    onClick: editEmailHandler,
  };
  const getActions = (): SettingsInfoRowAction[] => {
    if (hideEmailAddressChangeField) return [];
    if (pendingEmail) {
      return [
        { label: translate(email.verifyLabel), variant: "Emphasis", onClick: verifyEmailHandler },
        editAction,
      ];
    }
    return [editAction];
  };

  return (
    <React.Fragment>
      {!isLoading && (
        <SettingsInfoRow
          idPrefix="account-info-email"
          label={translate(userOver13 ? email.label : email.parent.parentalRecoveryEmailLabel)}
          value={value}
          description={description}
          badges={badges}
          badgePosition={pendingEmail ? "Label" : "Trailing"}
          actions={getActions()}
        />
      )}
      {verifyEmailModal}
      {setEmailModalV2}
    </React.Fragment>
  );
};

export default EmailSetting;
