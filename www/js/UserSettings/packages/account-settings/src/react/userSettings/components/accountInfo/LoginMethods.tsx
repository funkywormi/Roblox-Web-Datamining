import { useTranslation } from "react-utilities";
import React from "react";
import { DeviceMeta } from "Roblox";
import { SettingsList } from "@rbx/account-settings-entry-points/settingsComponents";
import SettingsSection from "../../../common/components/SettingsSection";
import PasswordSetting from "./PasswordSetting";
import PasskeySetting from "./PasskeySetting";
import { useGetAccountInfoQuery } from "../../../apis/legacyAccountSettingsApi";
import accountInfoTranslationConstants from "../../constants/contentConstants/accountInfoTranslationConstants";
import { useGetSettingsUiPolicyQuery } from "../../../apis/universalAppConfigurationApi";
import { isAndroidPasskeyEnabled } from "../../utils/authUtils";

export const LoginMethods = (): JSX.Element => {
  const { data: accountInfo } = useGetAccountInfoQuery();
  const { data: uiPolicy } = useGetSettingsUiPolicyQuery();

  const { translate } = useTranslation();
  return (
    <SettingsSection title={translate(accountInfoTranslationConstants.headings.loginMethods)}>
      <React.Fragment>
        {(!DeviceMeta().isInApp ||
          DeviceMeta().isIosApp ||
          (DeviceMeta().isAndroidApp && isAndroidPasskeyEnabled())) && <PasskeySetting />}
        {uiPolicy?.displayPasswordRow && accountInfo?.HasValidPasswordSet && (
          // Spaced from the next section, as in the design.
          <div className="margin-bottom-small">
            <SettingsList>
              <PasswordSetting />
            </SettingsList>
          </div>
        )}
      </React.Fragment>
    </SettingsSection>
  );
};

export default LoginMethods;
