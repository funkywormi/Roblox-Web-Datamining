import {
  TGenericSetting,
  TGenericSettingValue,
  TGenericUpdateSettingResponse,
} from "../types/genericUserSettingsTypes";
import {
  TChannelSettings,
  TOptionValue,
  TUpdateUserSettingValueResponseBody,
} from "../types/userSettingsTypes";

const toNotificationChannels = ({ channelSettings }: TChannelSettings): TGenericSettingValue => ({
  notificationChannels: {
    channels: channelSettings.map(({ channelName, setting }) => ({ channelName, value: setting })),
  },
});

const toGenericValue = (value?: TOptionValue): TGenericSettingValue | undefined => {
  if (typeof value === "string") {
    return { enumValue: value };
  }
  if (typeof value === "object" && "channelSettings" in value) {
    return toNotificationChannels(value);
  }
  return undefined;
};

/**
 * Converts a V2 setting update into a generic setting update.
 *
 * Returns `undefined` for a value that is not an enum or notification channels, which are the
 * only values that Account Settings updates through V2.
 */
export const toGenericSettingUpdate = (
  settingKey: string,
  value?: TOptionValue,
): TGenericSetting | undefined => {
  const genericValue = toGenericValue(value);
  if (genericValue === undefined) {
    return undefined;
  }
  return { settingKey, value: genericValue };
};

/**
 * Converts a generic setting update response into the V2 shape.
 *
 * E.g., `[{ settingKey: "themeType", value: { enumValue: "Dark" } }]` becomes
 * `{ themeType: "Dark" }`.
 */
export const genericSettingUpdateResponseToV2 = (
  response: TGenericUpdateSettingResponse,
): TUpdateUserSettingValueResponseBody => {
  const cascadingSettingUpdates: Record<string, string | undefined> = {};
  for (const { settingKey, value } of response.cascadingSettingUpdates) {
    cascadingSettingUpdates[settingKey] = value?.enumValue;
  }
  return { cascadingSettingUpdates };
};
