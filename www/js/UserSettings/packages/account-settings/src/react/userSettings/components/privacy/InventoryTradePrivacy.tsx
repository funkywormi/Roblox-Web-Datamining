import React, { useMemo } from "react";
import {
  ChallengeAbandonedError,
  UserPrivacyLevel,
  TUpdateUserSettingValueRequest,
  TradeQualityFilterValue,
  UserSetting,
  useSnackbar,
} from "@rbx/user-settings";
import { useWrappedTranslation } from "../../hooks/useWrappedTranslation";
import { useUpdateUserSettingValueMutation } from "../../../apis/userSettingsApi";
import SettingsSection from "../../../common/components/SettingsSection";
import privacyTranslationConstants from "../../constants/contentConstants/privacyTranslationConstants";
import {
  getInventoryVisibilityOptions,
  getTradePrivacyOptions,
  getTradeQualityFilterOptions,
} from "../../constants/privacy/privacyConstants";
import RadioButtonOptionsWithParentalConsent from "../../../common/components/RadioButtonOptionsWithParentalConsent";
import { filterRadioButtonOptions } from "../../../../core/utils/settingOptionsUtils";
import useGetSettingsAndOptions from "../../../apis/hooks/useGetSettingsAndOptions";
import { useGetSettingsUiPolicyQuery } from "../../../apis/universalAppConfigurationApi";
import {
  handleChildSettingsUpdateError,
  getSuccessMessageKeyForUserSettingsUpdate,
} from "../../utils/successMessageUtils";
import { TSettingUpdateProps } from "../../../../types/settingUpdateTypes";

export const InventoryTradePrivacy = ({
  childUserId,
  onUpdateSetting,
  showTradeQualityFilter = true,
}: {
  childUserId?: number;
  showTradeQualityFilter?: boolean;
} & TSettingUpdateProps): JSX.Element => {
  const { translate } = useWrappedTranslation();
  const { snackbarService } = useSnackbar();
  const [updateSettingValue] = useUpdateUserSettingValueMutation();
  const [settingsAndOptions] = useGetSettingsAndOptions(childUserId);
  const { data: uiPolicy } = useGetSettingsUiPolicyQuery();
  const shouldShowTradeQualityFilter =
    showTradeQualityFilter &&
    Boolean(uiPolicy?.displayTradeQualityFilter) &&
    Boolean(uiPolicy?.isTradeQualityFilterInSettingsRolledOut) &&
    Boolean(settingsAndOptions?.[UserSetting.tradeQualityFilter]);

  const updateInventoryVisibility = async (
    newPrivacyLevel: UserPrivacyLevel,
    { usePrologue = false }: { usePrologue?: boolean } = {},
  ) => {
    try {
      const updateBody: TUpdateUserSettingValueRequest = {
        childUserId,
        setting: UserSetting.whoCanSeeMyInventory,
        value: newPrivacyLevel,
        ...(usePrologue && { usePrologue: true }),
      };
      if (onUpdateSetting) {
        await onUpdateSetting(updateBody);
        return;
      }
      const result = await updateSettingValue(updateBody).unwrap();
      const successMessageKey = getSuccessMessageKeyForUserSettingsUpdate(updateBody, result);
      if (successMessageKey) {
        snackbarService.success(translate(successMessageKey));
      }
    } catch (error) {
      // Ignore challenge abandons for errors.
      if (error !== ChallengeAbandonedError) {
        const errorKey = handleChildSettingsUpdateError(
          error,
          childUserId,
          UserSetting.whoCanSeeMyInventory,
        );
        if (errorKey) {
          snackbarService.warning(translate(errorKey));
        }
      }
    }
  };

  const updateTradePrivacy = async (
    newPrivacyLevel: UserPrivacyLevel,
    { usePrologue = false }: { usePrologue?: boolean } = {},
  ) => {
    try {
      const updateBody: TUpdateUserSettingValueRequest = {
        childUserId,
        setting: UserSetting.whoCanTradeWithMe,
        value: newPrivacyLevel,
        ...(usePrologue && { usePrologue: true }),
      };
      if (onUpdateSetting) {
        await onUpdateSetting(updateBody);
        return;
      }
      const result = await updateSettingValue(updateBody).unwrap();
      const successMessageKey = getSuccessMessageKeyForUserSettingsUpdate(updateBody, result);
      if (successMessageKey) {
        snackbarService.success(translate(successMessageKey));
      }
    } catch (error) {
      // Ignore challenge abandons for errors.
      if (error !== ChallengeAbandonedError) {
        const errorKey = handleChildSettingsUpdateError(
          error,
          childUserId,
          UserSetting.whoCanTradeWithMe,
        );
        if (errorKey) {
          snackbarService.warning(translate(errorKey));
        }
      }
    }
  };

  const updateTradeQualityFilter = async (
    newTradeQuality: TradeQualityFilterValue,
    { usePrologue = false }: { usePrologue?: boolean } = {},
  ) => {
    try {
      const updateBody: TUpdateUserSettingValueRequest = {
        childUserId,
        setting: UserSetting.tradeQualityFilter,
        value: newTradeQuality,
        ...(usePrologue && { usePrologue: true }),
      };
      const result = await updateSettingValue(updateBody).unwrap();
      const successMessageKey = getSuccessMessageKeyForUserSettingsUpdate(updateBody, result);
      if (successMessageKey) {
        snackbarService.success(translate(successMessageKey));
      }
    } catch (error) {
      if (error !== ChallengeAbandonedError) {
        const errorKey = handleChildSettingsUpdateError(
          error,
          childUserId,
          UserSetting.tradeQualityFilter,
        );
        if (errorKey) {
          snackbarService.warning(translate(errorKey));
        }
      }
    }
  };

  const inventoryVisibilityOptions = useMemo(() => {
    let options = getInventoryVisibilityOptions();
    options = filterRadioButtonOptions(
      options,
      settingsAndOptions?.[UserSetting.whoCanSeeMyInventory]?.options || [],
    );
    return options;
  }, [settingsAndOptions]);

  const tradePrivacyOptions = useMemo(() => {
    let options = getTradePrivacyOptions();
    options = filterRadioButtonOptions(
      options,
      settingsAndOptions?.[UserSetting.whoCanTradeWithMe]?.options || [],
    );
    return options;
  }, [settingsAndOptions]);

  const tradeQualityFilterOptions = useMemo(() => {
    let options = getTradeQualityFilterOptions();
    options = filterRadioButtonOptions(
      options,
      settingsAndOptions?.[UserSetting.tradeQualityFilter]?.options || [],
    );
    return options;
  }, [settingsAndOptions]);

  // Trading is no longer Plus-only, so the section has no general description. The inherited
  // settings note is shown only when the trade setting is, since inventory visibility caps it.
  const description = settingsAndOptions?.[UserSetting.whoCanTradeWithMe]
    ? translate(privacyTranslationConstants.inheritedSettingsDescription)
    : undefined;

  return (
    <SettingsSection description={description}>
      <React.Fragment>
        {settingsAndOptions?.[UserSetting.whoCanSeeMyInventory] && (
          <RadioButtonOptionsWithParentalConsent
            title={translate(privacyTranslationConstants.inventoryVisibilityLabel)}
            settingName={UserSetting.whoCanSeeMyInventory}
            options={inventoryVisibilityOptions}
            className="section-content"
            childUserId={childUserId}
            onOptionSelected={updateInventoryVisibility}
          />
        )}
        {settingsAndOptions?.[UserSetting.whoCanTradeWithMe] && (
          <RadioButtonOptionsWithParentalConsent
            title={translate(privacyTranslationConstants.tradingLabel)}
            settingName={UserSetting.whoCanTradeWithMe}
            options={tradePrivacyOptions}
            className="section-content"
            childUserId={childUserId}
            onOptionSelected={updateTradePrivacy}
            description={translate(
              childUserId
                ? privacyTranslationConstants.parentSideTradingDescription
                : privacyTranslationConstants.tradingDescription,
            )}
          />
        )}
        {shouldShowTradeQualityFilter && (
          <RadioButtonOptionsWithParentalConsent
            title={translate(privacyTranslationConstants.tradeQualityLabel)}
            settingName={UserSetting.tradeQualityFilter}
            options={tradeQualityFilterOptions}
            className="section-content"
            childUserId={childUserId}
            onOptionSelected={updateTradeQualityFilter}
            description={translate(privacyTranslationConstants.tradeQualityDescription)}
          />
        )}
      </React.Fragment>
    </SettingsSection>
  );
};

InventoryTradePrivacy.defaultProps = {
  childUserId: undefined,
};

export default InventoryTradePrivacy;
