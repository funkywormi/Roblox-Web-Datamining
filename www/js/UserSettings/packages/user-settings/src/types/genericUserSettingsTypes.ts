// Types for settings read and written through the generic user settings API. Each setting has one
// of the value types in GenericSettingType, so a new setting with one of these types needs no
// change here.

export enum GenericSettingType {
  Enum = "enum",
  Integer = "integer",
  TimeWindow = "timeWindow",
  Notification = "notification",
  KeyedInteger = "keyedInteger",
  /** The API couldn't read this setting, so it has no value or options. */
  Unsupported = "unsupported",
}

/** An action required to choose an option. */
export enum GenericActionType {
  None = "None",
  SelfUpdateSetting = "SelfUpdateSetting",
  ParentConsent = "ParentConsent",
  ContentAgeRestrictionVerification = "ContentAgeRestrictionVerification",
  Inherited = "Inherited",
  ParentConsentInherited = "ParentConsentInherited",
  FacialAgeEstimation = "FacialAgeEstimation",
  IdVerification = "IdVerification",
  VpcForFae = "VpcForFae",
  AgeCheckPending = "AgeCheckPending",
  ReadableButNotActionable = "ReadableButNotActionable",
}

/** A start and end time, each in minutes. */
export type TGenericTimeWindow = {
  startMinutes: number;
  endMinutes: number;
};

export type TGenericNotificationChannel = {
  /** The channel's name, such as `Push`. */
  channelName: string;
  /** "Enabled" or "Disabled". */
  value: string;
};

export type TGenericKeyedInteger = {
  key: string;
  /**
   * Required. `unset` explicitly clears the integer for this key, which is not the same as leaving
   * the key out.
   */
  value?: TGenericInteger;
};

/** An integer, or `unset` for one that is explicitly cleared. Exactly one property is set. */
export type TGenericInteger = {
  value?: number;
  unset?: Record<string, never>;
};

/** A value of the setting's type. Exactly one property is set. */
export type TGenericSettingValue = {
  enumValue?: string;
  intValue?: TGenericInteger;
  timeWindow?: TGenericTimeWindow;
  notificationChannels?: { channels: TGenericNotificationChannel[] };
  keyedIntegerValues?: { values: TGenericKeyedInteger[] };
};

export type TGenericSettingOption = {
  /** Absent means any value of the setting's type. */
  choice?: TGenericSettingValue;
  /**
   * The actions required to choose this option, in order, such as `ParentConsent`. An
   * action added after this client was built isn't in GenericActionType.
   */
  requiredActionTypes: string[];
};

export type TGenericSettingWithOptions = {
  settingKey: string;
  type: GenericSettingType;
  value?: TGenericSettingValue;
  options: TGenericSettingOption[];
};

export type TGenericSetting = {
  settingKey: string;
  value?: TGenericSettingValue;
};

/** The response of GET settings-and-options and GET child-settings-generic. */
export type TGenericSettingsAndOptionsResponse = {
  settings: TGenericSettingWithOptions[];
};

/** The response of POST `/v3/user-settings`, whose body is a `TGenericSetting`. */
export type TGenericUpdateSettingResponse = {
  cascadingSettingUpdates: TGenericSetting[];
};
