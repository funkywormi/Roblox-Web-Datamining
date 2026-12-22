import React from "react";
import { Loading } from "react-style-guide";
import { SettingsList } from "@rbx/account-settings-entry-points/settingsComponents";
import SettingsSection from "../../../common/components/SettingsSection";
import Username from "./Username";
import PasswordSetting from "./PasswordSetting";
import EmailSetting from "./EmailSetting";
import PhoneNumberSetting from "./PhoneSetting";
import DisplayName from "./DisplayName";
import { useGetAccountInfoQuery } from "../../../apis/legacyAccountSettingsApi";
import { useGetAuthMetadataQuery } from "../../../apis/authApi";
import { useGetSettingsUiPolicyQuery } from "../../../apis/universalAppConfigurationApi";
import { phoneRootElementId } from "../../constants/phoneConstants";

export const AccountInfo = (): JSX.Element => {
  const { data: accountInfo, isLoading } = useGetAccountInfoQuery();
  const { data: uiPolicy } = useGetSettingsUiPolicyQuery();
  const { data: authMetadata, isLoading: isLoadingAuthMetadata } = useGetAuthMetadataQuery();

  /* If passkeys feature is enabled, the password setting goes under the Login Methods section. */
  const displayPasswordRowInAccountInfo =
    !isLoadingAuthMetadata &&
    uiPolicy?.displayPasswordRow &&
    accountInfo?.HasValidPasswordSet &&
    !authMetadata?.IsPasskeyFeatureEnabled;

  return (
    <SettingsSection id="rbx-account-info-header">
      {isLoading ? (
        <Loading />
      ) : (
        <React.Fragment>
          {/* Spaced from the next section, as in the design. */}
          <div className="margin-bottom-small">
            <SettingsList>
              {accountInfo?.IsDisplayNamesEnabled && <DisplayName />}
              <Username />
              {displayPasswordRowInAccountInfo && <PasswordSetting />}
              {uiPolicy?.displayPhoneNumber && <PhoneNumberSetting />}
              {uiPolicy?.displayEmailAddress && <EmailSetting />}
            </SettingsList>
          </div>
          {/* Outside the list, which holds only rows. The phone upsell mounts here. */}
          {uiPolicy?.displayPhoneNumber && <div id={phoneRootElementId} />}
        </React.Fragment>
      )}
    </SettingsSection>
  );
};

export default AccountInfo;
