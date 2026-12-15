import { OptionType, RequirementType, UserSetting } from "../enums/userSettingsEnums";
import {
  GenericActionType,
  GenericSettingType,
  TGenericSettingOption,
  TGenericSettingsAndOptionsResponse,
  TGenericSettingValue,
} from "../types/genericUserSettingsTypes";
import {
  TOption,
  TSettingOptionWithActions,
  TUserSettingsAndOptionsV2,
  TUserSettingsAndOptionsV2Body,
} from "../types/userSettingsTypes";

// The generic read only returns the settings it is asked for, so every key of
// `TUserSettingsAndOptionsV2Body` must be listed here. A missing key is a type error.
const settingsAndOptionsV2BodyKeys: Record<keyof TUserSettingsAndOptionsV2Body, true> = {
  [UserSetting.whoCanWhisperChatWithMeInExperiences]: true,
  [UserSetting.whoCanChatWithMeInExperiences]: true,
  [UserSetting.whoCanSeeMySocialNetworks]: true,
  [UserSetting.allowCrossAgeGroupStudioCollaboration]: true,
  [UserSetting.privatePlaytest]: true,
  [UserSetting.aggregatedDesktopNotifications]: true,
  [UserSetting.whoCanPartyWithMe]: true,
  [UserSetting.whoCanUsePartyChatWithMe]: true,
  [UserSetting.whoCanUsePartyVoiceWithMe]: true,
  [UserSetting.allowPresetChat]: true,
  [UserSetting.allowIdentityVerification]: true,
  [UserSetting.robuxTransferLimits]: true,
  [UserSetting.robuxTransferApprovalMode]: true,
  [UserSetting.iarcAgeRating]: true,
  [UserSetting.allowThirdPartyFriendAccess]: true,
  [UserSetting.whoCanSeeMyFriendsList]: true,
  [UserSetting.whoCanSeeMyPastUsernames]: true,
  [UserSetting.whoCanSeeMyAboutSection]: true,
};

/** The settings returned by the V2 settings and options read. */
export const genericSettingsAndOptionsKeys: readonly string[] = [
  ...Object.keys(settingsAndOptionsV2BodyKeys),
  // Also returned by V2, but missing from `TUserSettingsAndOptionsV2Body`.
  UserSetting.accountTheme,
  "allowAIRephrase",
  "allowThirdPartySummary",
  "momentsUsageLimit",
];

// V2 names the parent consent action `ParentalConsent`. All other actions share the same name.
const renamedRequirementTypes = new Map<string, RequirementType>([
  [GenericActionType.ParentConsent, RequirementType.ParentalConsent],
]);

const toRequirementType = (actionType: string): RequirementType =>
  // Unknown actions are passed through as is, like in V2, which blocks updates to their options.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  renamedRequirementTypes.get(actionType) ?? (actionType as RequirementType);

const toOptionV2 = ({ choice }: TGenericSettingOption): TOption => {
  // No choice means that any integer is accepted, e.g., any Robux transfer limit.
  if (choice === undefined) {
    return { optionType: OptionType.Integer };
  }
  return { optionValue: choice.enumValue };
};

const toOptionWithActionsV2 = (option: TGenericSettingOption): TSettingOptionWithActions => ({
  option: toOptionV2(option),
  requiredActions: option.requiredActionTypes.map(toRequirementType),
});

// E.g., `{ daily: 500, monthly: null }`, where `null` is a cleared integer.
const toKeyedIntegersV2 = (value: TGenericSettingValue): Record<string, number | null> => {
  const integers: Record<string, number | null> = {};
  for (const keyed of value.keyedIntegerValues?.values ?? []) {
    integers[keyed.key] = keyed.value?.value ?? null;
  }
  return integers;
};

const currentValueConverters: Partial<
  Record<GenericSettingType, (value: TGenericSettingValue) => unknown>
> = {
  [GenericSettingType.Enum]: value => value.enumValue,
  [GenericSettingType.Integer]: value => value.intValue?.value,
  [GenericSettingType.KeyedInteger]: toKeyedIntegersV2,
};

/**
 * Converts a generic settings and options response into the V2 shape.
 *
 * Settings of a type that V2 does not return (e.g., time windows) are omitted.
 */
export const genericSettingsAndOptionsToV2 = (
  response: TGenericSettingsAndOptionsResponse,
): TUserSettingsAndOptionsV2Body => {
  const settings: Record<string, TUserSettingsAndOptionsV2<unknown>> = {};
  for (const setting of response.settings) {
    const toCurrentValue = currentValueConverters[setting.type];
    if (toCurrentValue !== undefined) {
      settings[setting.settingKey] = {
        currentValue: setting.value && toCurrentValue(setting.value),
        options: setting.options.map(toOptionWithActionsV2),
      };
    }
  }
  return settings as TUserSettingsAndOptionsV2Body;
};
