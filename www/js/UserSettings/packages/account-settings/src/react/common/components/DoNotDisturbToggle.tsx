import React from "react";
import { List, ListItem, ListItemTrailingIcon } from "@rbx/foundation-ui";
import { TUserSettingAndOptions, UserSetting, TDoNotDisturbTimeWindow } from "@rbx/user-settings";
import useGetSettingsAndOptions from "../../apis/hooks/useGetSettingsAndOptions";
import useWrappedTranslation from "../../userSettings/hooks/useWrappedTranslation";
import SettingSubListItem from "./routing/SettingSubListItem";
import { minutesToTimeString } from "../../userSettings/utils/doNotDisturbUtils";
import parentalControlsTranslationConstants from "../../userSettings/constants/contentConstants/parentalControlsTranslationConstants";
import useDoNotDisturbTimePickerModal from "../hooks/modals/useDoNotDisturbTimePickerModal";
import ToggleWithParentalConsent from "./ToggleWithParentalConsent";
import { TSettingUpdateProps } from "../../../types/settingUpdateTypes";
import { useGetSettingsUiPolicyQuery } from "../../apis/universalAppConfigurationApi";

/*
  A toggle component for Do Not Disturb setting with time pickers
  Pass translated text to this component
*/
export const DoNotDisturbToggle = ({
  label,
  inputId,
  settingName,
  childUserId,
  description,
  onUpdateSetting,
}: {
  label: string;
  inputId: string;
  settingName: UserSetting.doNotDisturb;
  childUserId?: number | undefined;
  description?: string;
} & TSettingUpdateProps): JSX.Element => {
  const { translate } = useWrappedTranslation();
  const { notifications } = parentalControlsTranslationConstants;
  const { data: uiPolicy } = useGetSettingsUiPolicyQuery();
  const isHintTextEnabled = uiPolicy?.isSettingsHintTextEnabledForAllSettings ?? false;

  // Retrieve settings to determine current time window
  const [settingsAndOptions] = useGetSettingsAndOptions(childUserId);

  const timeWindow = (settingsAndOptions as Record<string, TUserSettingAndOptions<any>>)?.[
    UserSetting.doNotDisturbTimeWindow
  ]?.currentValue as TDoNotDisturbTimeWindow | undefined;

  // Time picker modals
  const [timePickerModals, startTimeModalService, endTimeModalService] =
    useDoNotDisturbTimePickerModal(
      childUserId,
      timeWindow,
      onUpdateSetting
        ? value =>
            onUpdateSetting({ childUserId, setting: UserSetting.doNotDisturbTimeWindow, value })
        : undefined,
    );

  const getAdditionalContent = (isToggleOn: boolean): React.ReactNode => (
    <React.Fragment>
      {/* Time picker section - only shown when toggle is enabled */}
      {isToggleOn && timeWindow && (
        <div className="do-not-disturb-time-container">
          <SettingSubListItem
            title={translate(notifications.doNotDisturb.startTime)}
            currentSettingValueComponent={
              <span>
                {minutesToTimeString(
                  timeWindow.startTimeMinutes,
                  translate(notifications.doNotDisturb.timeLabels.am),
                  translate(notifications.doNotDisturb.timeLabels.pm),
                )}
              </span>
            }
            showArrow
            onClick={() => startTimeModalService.open()}
          />
          <div className="rbx-divider" />
          <SettingSubListItem
            title={translate(notifications.doNotDisturb.endTime)}
            currentSettingValueComponent={
              <span>
                {minutesToTimeString(
                  timeWindow.endTimeMinutes,
                  translate(notifications.doNotDisturb.timeLabels.am),
                  translate(notifications.doNotDisturb.timeLabels.pm),
                )}
              </span>
            }
            showArrow
            onClick={() => endTimeModalService.open()}
          />
        </div>
      )}

      {/* Time picker modals */}
      {timePickerModals}
    </React.Fragment>
  );

  const formatTime = (minutes: number): string =>
    minutesToTimeString(
      minutes,
      translate(notifications.doNotDisturb.timeLabels.am),
      translate(notifications.doNotDisturb.timeLabels.pm),
    );

  const getTimeRows = (isToggleOn: boolean): React.ReactNode => (
    <React.Fragment>
      {isToggleOn && timeWindow && (
        <List className="stroke-standard stroke-default radius-large clip">
          <ListItem
            isContained={false}
            size="Medium"
            divider="Full"
            title={translate(notifications.doNotDisturb.startTime)}
            metadata={formatTime(timeWindow.startTimeMinutes)}
            trailing={
              <ListItemTrailingIcon
                name="icon-regular-chevron-large-right"
                className="rtl:[transform:scaleX(-1)]"
              />
            }
            onSelect={() => startTimeModalService.open()}
          />
          <ListItem
            isContained={false}
            size="Medium"
            divider="None"
            title={translate(notifications.doNotDisturb.endTime)}
            metadata={formatTime(timeWindow.endTimeMinutes)}
            trailing={
              <ListItemTrailingIcon
                name="icon-regular-chevron-large-right"
                className="rtl:[transform:scaleX(-1)]"
              />
            }
            onSelect={() => endTimeModalService.open()}
          />
        </List>
      )}
      {timePickerModals}
    </React.Fragment>
  );

  return (
    <ToggleWithParentalConsent
      onUpdateSetting={onUpdateSetting}
      label={label}
      inputId={inputId}
      settingName={settingName}
      childUserId={childUserId}
      description={description}
      getAdditionalContent={isHintTextEnabled ? getTimeRows : getAdditionalContent}
    />
  );
};

DoNotDisturbToggle.defaultProps = {
  childUserId: undefined,
  description: undefined,
};

export default DoNotDisturbToggle;
