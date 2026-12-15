import React from "react";
import { NavLink, Route } from "react-router-dom";
import classNames from "classnames";
import { Icon } from "@rbx/foundation-ui";
import { SettingsList as SettingsCardList } from "@rbx/account-settings-entry-points/settingsComponents";
import { TSettingsPage } from "../../../../types/commonTypes";
import SettingListItem from "./SettingListItem";
import SettingSubListItem from "./SettingSubListItem";
import SettingsSection from "../SettingsSection";
import useWrappedTranslation from "../../../userSettings/hooks/useWrappedTranslation";

interface SettingsListProps {
  subPages: Record<string, TSettingsPage>;
  routingPath?: string;
  description?: JSX.Element;
  isMainMenu?: boolean;
  onSelectPage?: (pageName: string) => void;
  isGrouped?: boolean;
}

const SettingsList: React.FC<SettingsListProps> = ({
  subPages,
  routingPath,
  description,
  isMainMenu,
  onSelectPage,
  isGrouped = false,
}) => {
  const { translate } = useWrappedTranslation();

  const renderNavLink = ({
    path,
    titleTranslationKey,
    currentValueComponent,
    disabled,
    name,
  }: TSettingsPage): JSX.Element => (
    <NavLink key={path} to={path} onClick={onSelectPage && (() => onSelectPage(name))}>
      {isMainMenu ? (
        <SettingListItem
          id={`setting-list-${name}`}
          title={titleTranslationKey ? translate(titleTranslationKey) : ""}
          currentSettingValueComponent={currentValueComponent}
          showArrow
        />
      ) : (
        <SettingSubListItem
          id={`setting-sub-list-${name}`}
          title={titleTranslationKey ? translate(titleTranslationKey) : ""}
          currentSettingValueComponent={currentValueComponent}
          showArrow
          disabled={disabled}
        />
      )}
      {!isMainMenu && <div className="rbx-divider" />}
    </NavLink>
  );

  const renderGroupedNavLink = ({
    path,
    titleTranslationKey,
    currentValueComponent,
    disabled,
    name,
  }: TSettingsPage): JSX.Element => {
    const isDisabled = !isMainMenu && disabled;
    return (
      <div key={path} role="listitem">
        <NavLink
          id={isMainMenu ? `setting-list-${name}` : `setting-sub-list-${name}`}
          to={path}
          aria-disabled={isDisabled || undefined}
          onClick={event => {
            if (isDisabled) {
              event.preventDefault();
              return;
            }
            onSelectPage?.(name);
          }}
          className={classNames(
            "flex items-center gap-xxlarge padding-x-xlarge padding-y-large no-underline hover:no-underline content-emphasis",
            isDisabled && "opacity-[0.5] cursor-default",
          )}
        >
          <span className="flex fill flex-col min-width-0">
            <span className="text-title-medium">
              {titleTranslationKey ? translate(titleTranslationKey) : ""}
            </span>
            {currentValueComponent && (
              <span className="text-body-medium content-default text-truncate-end text-no-wrap">
                {currentValueComponent}
              </span>
            )}
          </span>
          <Icon name="icon-regular-chevron-large-right" size="Medium" />
        </NavLink>
      </div>
    );
  };

  const navigation = isGrouped ? (
    <nav>
      <SettingsCardList>{Object.values(subPages).map(renderGroupedNavLink)}</SettingsCardList>
    </nav>
  ) : (
    <nav>{Object.values(subPages).map(renderNavLink)}</nav>
  );

  return routingPath ? (
    <Route exact path={routingPath}>
      {description && <SettingsSection description={description} />}
      {navigation}
    </Route>
  ) : (
    navigation
  );
};

export default SettingsList;
