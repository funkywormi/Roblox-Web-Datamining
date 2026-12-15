import {
  configureOptionDescription,
  hasInheritanceRequirement,
  hasRequirement,
} from "../../../core/utils/settingOptionsUtils";
import { TSettingUpdateProps } from "../../../types/settingUpdateTypes";
import React, { useEffect, useState } from "react";
import { Toggle, Button } from "react-style-guide";
import {
  SettingsList,
  SettingsToggleRow,
} from "@rbx/account-settings-entry-points/settingsComponents";
import { QueryStatus } from "@reduxjs/toolkit/dist/query";
import {
  TUpdateUserSettingValueRequest,
  TUserSettingAndOptions,
  TOptionValue,
  RequirementType,
  UserSetting,
  useSnackbar,
} from "@rbx/user-settings";
import { ParentConsentType } from "../../../types/parentConsentsTypes";

import SettingOptionLockedPill from "./SettingOptionLockedPill";
import {
  booleanToOption,
  isOptionBlockedByParentalConsentV2,
  optionToBoolean,
  optionToString,
} from "../../userSettings/utils/parentalControls/parentalConsentUtils";
import useGetPendingParentalConsentRequest from "../../userSettings/hooks/useGetPendingParentalConsentRequest";
import useCancelConsentRequestModal from "../hooks/modals/useCancelConsentRequestModal";
import SettingOptionPendingPill from "./SettingOptionPendingPill";
import useGetSettingsAndOptionsV2 from "../../apis/hooks/useGetSettingsAndOptionsV2";
import commonTranslationConstants from "../../userSettings/constants/contentConstants/commonTranslationConstants";
import { useUpdateUserSettingValueV2Mutation } from "../../apis/userSettingsApi";
import parentalControlsTranslationConstants from "../../userSettings/constants/contentConstants/parentalControlsTranslationConstants";
import InlineUserInput from "./InlineUserInput";
import { useGetSettingsUiPolicyQuery } from "../../apis/universalAppConfigurationApi";
import {
  disableBackLinkInterrupt,
  enableBackLinkInterrupt,
} from "../../userSettings/utils/backLinkUtils";
import {
  getSuccessMessageKeyForUserSettingsUpdate,
  handleChildSettingsUpdateError,
} from "../../userSettings/utils/successMessageUtils";
import privacyEventService from "../../userSettings/services/eventServices/privacyEventService";
import useWrappedTranslation from "../../userSettings/hooks/useWrappedTranslation";

export const ToggleWithParentalConsentV2 = ({
  label,
  inputId,
  settingName,
  childUserId,
  description,
  getAdditionalContent,
  auditHeader,
  onUpdateSetting,
}: {
  label: string;
  inputId: string;
  settingName: UserSetting;
  childUserId?: number | undefined;
  description?: string | JSX.Element;
  getAdditionalContent?: (isToggleOn: boolean) => React.ReactNode;
  auditHeader?: string;
} & TSettingUpdateProps): JSX.Element => {
  const { translate } = useWrappedTranslation();
  const { data: uiPolicy } = useGetSettingsUiPolicyQuery();
  const isHintTextEnabled = uiPolicy?.isSettingsHintTextEnabledForAllSettings ?? false;
  const { snackbarService } = useSnackbar();

  const [updateSettingValueV2] = useUpdateUserSettingValueV2Mutation();

  const [settingsAndOptions, isLoading, isError, , settingConsentRequirements] =
    useGetSettingsAndOptionsV2(childUserId);
  const status = !isLoading && !isError ? QueryStatus.fulfilled : QueryStatus.pending;
  const settingsAndOptionsStatus = status;

  const [isToggleOn, setIsToggleOn] = useState<boolean>(false);
  const [displayAskParentButton, setDisplayAskParentButton] = useState(false);

  // Whether there is a pending consent request for the user setting
  const pendingConsent = useGetPendingParentalConsentRequest(
    ParentConsentType.UpdateUserSetting,
    settingName,
    childUserId,
  );
  const pendingConsentValue = pendingConsent?.consentData?.[settingName];

  // Modal for revoking consent request
  const [cancelConsentRequestModal, cancelConsentRequestModalService] =
    useCancelConsentRequestModal({
      pendingConsent,
    });

  const currOptionAsBoolean = optionToBoolean(
    (settingsAndOptions as Record<string, TUserSettingAndOptions<TOptionValue>>)?.[settingName]
      ?.currentValue ?? false,
  );

  const oppositeOption = booleanToOption(!currOptionAsBoolean, settingName);
  const optionUnavailable =
    onUpdateSetting !== undefined &&
    (!(settingsAndOptions as Record<string, TUserSettingAndOptions<TOptionValue>>)?.[
      settingName
    ]?.options?.some(option => option.option.optionValue === oppositeOption) ||
      hasInheritanceRequirement(
        settingConsentRequirements?.[settingName]?.[String(oppositeOption)],
      ) ||
      hasRequirement(settingConsentRequirements?.[settingName]?.[String(oppositeOption)], [
        RequirementType.AgeCheckPending,
      ]));

  // Whether the setting requires parental consent to toggle to the opposite option (i.e enabled -> disabled)
  const parentalConsentRequired = isOptionBlockedByParentalConsentV2(
    settingConsentRequirements,
    settingName,
    oppositeOption,
  );

  // Whether the setting is blocked by conflicting inheritance
  // Note: V2 may need a separate function, but using the V1 version for now
  const optionBlockedByInheritance = false;

  const updateSettingValueHandler = async (newValue: boolean, usePrologue = false) => {
    try {
      const newSetting = booleanToOption(newValue, settingName);

      const updateBody: TUpdateUserSettingValueRequest = {
        childUserId,
        setting: settingName,
        value: newSetting,
        auditHeader,
        ...(usePrologue && { usePrologue: true, useRequirementsMapV2: true }),
      };
      if (onUpdateSetting) {
        await onUpdateSetting(updateBody);
        return;
      }
      const result = await updateSettingValueV2(updateBody).unwrap();
      const successMessageKey = getSuccessMessageKeyForUserSettingsUpdate(updateBody, result);
      if (successMessageKey) {
        snackbarService.success(translate(successMessageKey));
      }
    } catch (error) {
      const errorKey = handleChildSettingsUpdateError(error, childUserId, settingName);
      if (errorKey) {
        snackbarService.warning(translate(errorKey));
      }
    }
  };

  const onToggleHandler = async () => {
    if (pendingConsentValue) {
      cancelConsentRequestModalService.open();
      return;
    }
    // Like the V2 radios: the prologue asks the parent, and the toggle keeps its saved value.
    if (isHintTextEnabled && parentalConsentRequired) {
      privacyEventService.authButtonClickSettingsAskMyParent(settingName);
      await updateSettingValueHandler(!isToggleOn, true);
      return;
    }
    if (parentalConsentRequired && !isToggleOn !== currOptionAsBoolean) {
      setIsToggleOn(toggleOn => !toggleOn);
      setDisplayAskParentButton(true);
      enableBackLinkInterrupt(async () => {
        await updateSettingValueHandler(!isToggleOn);
      }, settingName);
      return;
    }
    if (!isToggleOn === currOptionAsBoolean) {
      // Skip the network call and just update UI if the user toggles back to the previous db value they already had
      setIsToggleOn(!isToggleOn);
      disableBackLinkInterrupt();
    } else {
      await updateSettingValueHandler(!isToggleOn);
    }
    setDisplayAskParentButton(false);
  };

  useEffect(() => {
    if (settingsAndOptionsStatus === QueryStatus.fulfilled) {
      const settingAndOptionsForSettingName = (
        settingsAndOptions as Record<string, TUserSettingAndOptions<TOptionValue>>
      )?.[settingName];
      const settingAsBoolean = optionToBoolean(
        settingAndOptionsForSettingName?.currentValue ?? false,
      );
      disableBackLinkInterrupt();
      setIsToggleOn(settingAsBoolean);
      setDisplayAskParentButton(false);
    }
  }, [settingsAndOptions, settingName, settingsAndOptionsStatus]);

  const parentalConsentComponents = (displayAskParentButton || pendingConsentValue) && (
    <div className="request-consent-button-container">
      {/* Ask parent button */}
      {displayAskParentButton && !pendingConsentValue && (
        <Button
          className="ask-parent-button"
          variant={Button.variants.primary}
          onClick={async () => {
            privacyEventService.authButtonClickSettingsAskMyParent(settingName);
            await updateSettingValueHandler(isToggleOn);
          }}
        >
          {translate(parentalControlsTranslationConstants.parentalConsents.askMyParent)}
        </Button>
      )}

      {/* Cancel request button */}
      {pendingConsentValue && (
        <Button
          className="cancel-request-button"
          variant={Button.variants.secondary}
          onClick={() => cancelConsentRequestModalService.open()}
        >
          {translate(parentalControlsTranslationConstants.parentalConsents.cancelRequest)}
        </Button>
      )}
    </div>
  );

  if (isHintTextEnabled) {
    let hint = pendingConsentValue
      ? translate(commonTranslationConstants.hintText.vpcPending)
      : configureOptionDescription(
          settingConsentRequirements?.[settingName]?.[optionToString(oppositeOption)] ?? [],
          translate,
          childUserId,
        );
    // configureOptionDescription has no ParentConsentInherited case, so match V1 here.
    if (!hint && parentalConsentRequired && !childUserId) {
      hint = translate(commonTranslationConstants.hintText.vpcRequired);
    }

    return (
      <React.Fragment>
        <div
          id={inputId}
          className="parental-consent-toggle-container flex flex-col gap-small margin-bottom-medium"
        >
          <SettingsList>
            <SettingsToggleRow
              idPrefix={inputId}
              label={label}
              description={description}
              isChecked={isToggleOn}
              onCheckedChange={onToggleHandler}
              isDisabled={optionBlockedByInheritance || optionUnavailable}
              hint={hint}
            />
          </SettingsList>
          {getAdditionalContent?.(isToggleOn)}
        </div>
        {cancelConsentRequestModal}
      </React.Fragment>
    );
  }

  return (
    <React.Fragment>
      <div className="section-content parental-consent-toggle-container">
        <InlineUserInput label={label}>
          <React.Fragment>
            <div id={inputId} className="parental-consent-toggle">
              {pendingConsentValue && <SettingOptionPendingPill />}
              {parentalConsentRequired && !pendingConsentValue && <SettingOptionLockedPill />}
              <Toggle
                isOn={isToggleOn}
                onToggle={onToggleHandler}
                isDisabled={optionBlockedByInheritance || optionUnavailable}
              />
            </div>
          </React.Fragment>
        </InlineUserInput>

        {description && <div className="small text">{description}</div>}

        {parentalConsentComponents}

        {/* Additional content provided by parent component */}
        {getAdditionalContent?.(isToggleOn)}
      </div>
      {cancelConsentRequestModal}
    </React.Fragment>
  );
};

ToggleWithParentalConsentV2.defaultProps = {
  childUserId: undefined,
  description: undefined,
  getAdditionalContent: undefined,
  auditHeader: undefined,
};

export default ToggleWithParentalConsentV2;
