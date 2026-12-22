import React from "react";
import { useTranslation } from "react-utilities";
import { SettingsInfoRow } from "@rbx/account-settings-entry-points/settingsComponents";
import accountInfoTranslationConstants from "../../constants/contentConstants/accountInfoTranslationConstants";
import useChangeDisplayNameModal from "../../../common/hooks/modals/useChangeDisplayNameModal";
import { useGetAccountInfoQuery } from "../../../apis/legacyAccountSettingsApi";
import { useGetDisplayAgedUpDisplayNameQuery } from "../../../apis/experimentApi";
import { useGetDisplayNamesPolicyQuery } from "../../../apis/universalAppConfigurationApi";

export const DisplayName = (): JSX.Element => {
  const { data: accountInfo } = useGetAccountInfoQuery();
  const { data: displayAgedUpDisplayNameFromIXP } = useGetDisplayAgedUpDisplayNameQuery();
  const { data: displayNamesPolicy } = useGetDisplayNamesPolicyQuery();
  const displayAgedUpDisplayName =
    (displayAgedUpDisplayNameFromIXP || displayNamesPolicy?.RealNamesInDisplayNamesEnabled) ??
    false;
  const { translate } = useTranslation();

  const { displayName } = accountInfoTranslationConstants;

  const [displayNameModal, displayNameModalService] = useChangeDisplayNameModal();

  return (
    <React.Fragment>
      {displayNameModal}
      <SettingsInfoRow
        idPrefix="account-info-display-name"
        label={
          displayAgedUpDisplayName
            ? translate(displayName.agedUp.label)
            : translate(displayName.label)
        }
        value={accountInfo?.DisplayName ?? ""}
        actions={[
          {
            label: displayAgedUpDisplayName
              ? translate(displayName.agedUp.modalTitle)
              : translate(displayName.modalTitle),
            icon: "icon-regular-pencil-square",
            onClick: displayNameModalService.open,
          },
        ]}
      />
    </React.Fragment>
  );
};

export default DisplayName;
