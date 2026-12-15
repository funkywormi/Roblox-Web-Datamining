import React, { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-utilities";
import { Dropdown, Menu, MenuItem, MenuSection } from "@rbx/foundation-ui";
import buildBirthdateDropdownOptions from "./buildBirthdateDropdownOptions";
import accountInfoTranslationConstants from "../constants/contentConstants/accountInfoTranslationConstants";
import { TUserBirthdate } from "../../../types/accountInformationTypes";
import { useGetBirthdateQuery } from "../../apis/usersApi";
import { useGetVerifiedAgeQuery } from "../../apis/ageVerificationApi";
import { useGetAccountInfoQuery } from "../../apis/legacyAccountSettingsApi";
import birthdayUtils from "../utils/birthdayUtils";
import accountInfoEventService from "../services/eventServices/accountInfoEventService";
import { maximumValidAge, minimumValidAge } from "../constants/accountInfo/accountInfoConstants";
import { useGetSettingsUiPolicyQuery } from "../../apis/universalAppConfigurationApi";

const useBirthdateSelector = (): [TUserBirthdate, JSX.Element, () => void, boolean] => {
  const { data: birthdate } = useGetBirthdateQuery();
  const { data: verifiedAge } = useGetVerifiedAgeQuery();
  const { data: accountInfo } = useGetAccountInfoQuery();
  const { data: settingsUiPolicy } = useGetSettingsUiPolicyQuery();

  const { translate, intl } = useTranslation();
  const { birthdate: birthdateTranslation } = accountInfoTranslationConstants;

  const [selectedBirthdate, setSelectedBirthdate] = useState<TUserBirthdate>(
    birthdayUtils.initialBirthday,
  );
  const [errorMessage, setErrorMessage] = useState<string | undefined>(" ");
  const currentAge = useMemo(() => {
    return birthdayUtils.calculateAge(birthdate);
  }, [birthdate]);

  useEffect(() => {
    if (birthdate) {
      if (currentAge >= minimumValidAge) {
        setSelectedBirthdate(birthdate);
      }
    }
  }, [birthdate]);

  const dropdownOptions = buildBirthdateDropdownOptions(
    translate,
    intl,
    selectedBirthdate,
    settingsUiPolicy?.birthdatePickerLowerBoundInclusive,
    settingsUiPolicy?.birthdatePickerUpperBoundInclusive,
  );

  const handleBirthdateSelection = (partName: string, value: string) => {
    const updatedBirthdate = { ...selectedBirthdate };
    updatedBirthdate[partName] = Number(value);
    // Once the date is complete the day options only cover the selected month, so a day past its
    // end (Jan 31 -> Feb) is clamped; otherwise the day dropdown has no matching option.
    const isSelectionCompleted = birthdayUtils.birthdateSeletionCompleted(updatedBirthdate);
    const newBirthdate = isSelectionCompleted
      ? birthdayUtils.getClosestValidDay(updatedBirthdate)
      : updatedBirthdate;
    setSelectedBirthdate(newBirthdate);

    if (isSelectionCompleted) {
      // user has all three parts of the birthdate selected
      const isSameDate = birthdayUtils.isSelectingTheSameDate(newBirthdate, birthdate);
      const newAge = birthdayUtils.calculateAge(newBirthdate);
      // We consider new age out of bound as false birthdate
      if (
        newAge < (settingsUiPolicy?.birthdatePickerLowerBoundInclusive ?? minimumValidAge) ||
        newAge > (settingsUiPolicy?.birthdatePickerUpperBoundInclusive ?? maximumValidAge)
      ) {
        setErrorMessage(translate(birthdateTranslation.errors.invalidBirthdateError));
        accountInfoEventService.birthdayUpdateModalError(
          verifiedAge?.isVerified ?? false,
          accountInfo?.UserAbove13 ?? false,
          birthdateTranslation.errors.invalidBirthdateError,
        );
      } else if (isSameDate) {
        setErrorMessage(translate(birthdateTranslation.errors.noChangeError));
        accountInfoEventService.birthdayUpdateModalError(
          verifiedAge?.isVerified ?? false,
          accountInfo?.UserAbove13 ?? false,
          birthdateTranslation.errors.noChangeError,
        );
      } else {
        setErrorMessage(undefined);
      }
    }
  };
  const clearSelectedBirthdate = () => {
    setSelectedBirthdate(
      birthdate &&
        currentAge >= (settingsUiPolicy?.birthdatePickerLowerBoundInclusive ?? minimumValidAge) &&
        currentAge <= (settingsUiPolicy?.birthdatePickerUpperBoundInclusive ?? maximumValidAge)
        ? birthdate
        : birthdayUtils.initialBirthday,
    );
    setErrorMessage(undefined);
  };
  const isBirthdayValid = !errorMessage;

  const calendarLabels: Record<string, string> = {
    day: translate(birthdateTranslation.calendar.day),
    month: translate(birthdateTranslation.calendar.month),
    year: translate(birthdateTranslation.calendar.year),
  };
  // errorMessage starts as " " so Save stays disabled until a selection is made, but only real
  // messages are shown.
  const visibleErrorMessage = errorMessage?.trim();

  const birthdateSelector = (
    <div id="birthdate-dropdown" className="flex flex-col gap-small">
      <div className="flex gap-small">
        {dropdownOptions.map(option => (
          <Dropdown
            key={option.id}
            className="basis-0 grow-1"
            size="Medium"
            ariaLabel={calendarLabels[option.class]}
            placeholder={calendarLabels[option.class] ?? ""}
            value={option.currentValue ? String(option.currentValue) : ""}
            hasError={Boolean(visibleErrorMessage)}
            onValueChange={value => {
              handleBirthdateSelection(option.name, value);
              accountInfoEventService.birthdayUpdateModalInteration(
                verifiedAge?.isVerified ?? false,
                accountInfo?.UserAbove13 ?? false,
              );
            }}
          >
            <Menu>
              <MenuSection>
                {option.options
                  .filter(item => Boolean(item.value))
                  .map(item => (
                    <MenuItem
                      key={`${option.id}-${String(item.value)}`}
                      value={String(item.value)}
                      title={item.label}
                    />
                  ))}
              </MenuSection>
            </Menu>
          </Dropdown>
        ))}
      </div>
      {visibleErrorMessage && (
        <p className="text-caption-small text-alert">{visibleErrorMessage}</p>
      )}
    </div>
  );

  return [selectedBirthdate, birthdateSelector, clearSelectedBirthdate, isBirthdayValid];
};

export default useBirthdateSelector;
