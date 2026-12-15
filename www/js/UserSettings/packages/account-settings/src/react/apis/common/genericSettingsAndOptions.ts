import {
  genericSettingsAndOptionsKeys,
  TGenericSettingsAndOptionsResponse,
  genericSettingsAndOptionsToV2,
  TUserSettingsAndOptionsV2Body,
} from "@rbx/user-settings";

export type TSettingsAndOptionsRequest = {
  /** Whether `readGenericSettings` is enabled in the `account-settings-ui` Guac policy. */
  readsGenericSettings: boolean;
};

export type TSettingsAndOptionsResponse =
  | TUserSettingsAndOptionsV2Body
  | TGenericSettingsAndOptionsResponse;

/** Search params for a generic read of the settings that the V2 read returns. */
export const getGenericSettingsAndOptionsParams = (
  params?: Record<string, string>,
): URLSearchParams => {
  const queryParams = new URLSearchParams(params);
  for (const settingKey of genericSettingsAndOptionsKeys) {
    queryParams.append("settingKeys", settingKey);
  }
  return queryParams;
};

// Settings without options cannot be viewed or modified.
const removeSettingsWithoutOptions = (
  settings: TUserSettingsAndOptionsV2Body,
): TUserSettingsAndOptionsV2Body => {
  const settingsWithOptions = { ...settings };
  for (const [settingName, setting] of Object.entries(settings)) {
    if (!setting?.options?.length) {
      delete settingsWithOptions[settingName as keyof TUserSettingsAndOptionsV2Body];
    }
  }
  return settingsWithOptions;
};

/** Normalizes a V2 or generic settings and options response into the V2 shape. */
export const toSettingsAndOptionsV2Body = (
  response: TSettingsAndOptionsResponse,
  { readsGenericSettings }: TSettingsAndOptionsRequest,
): TUserSettingsAndOptionsV2Body => {
  if (readsGenericSettings) {
    return removeSettingsWithoutOptions(
      genericSettingsAndOptionsToV2(response as TGenericSettingsAndOptionsResponse),
    );
  }
  return removeSettingsWithoutOptions(response as TUserSettingsAndOptionsV2Body);
};
