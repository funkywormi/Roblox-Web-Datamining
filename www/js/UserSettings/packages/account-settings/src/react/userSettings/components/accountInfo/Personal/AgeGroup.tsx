import React, { useEffect } from "react";
import { useTranslation } from "react-utilities";
import { QueryStatus } from "@reduxjs/toolkit/dist/query";
import { useSnackbar } from "@rbx/user-settings";
import { SettingsInfoRow } from "@rbx/account-settings-entry-points/settingsComponents";
import accountInfoTranslationConstants from "../../../constants/contentConstants/accountInfoTranslationConstants";
import { useGetAgeGroupQuery } from "../../../../apis/accountInsightsApi";
import commonTranslationConstants from "../../../constants/contentConstants/commonTranslationConstants";
import {
  useGetAccountInfoAgeVerificationPolicyQuery,
  useGetSettingsUiPolicyQuery,
} from "../../../../apis/universalAppConfigurationApi";

const ageGroupTranslationConstants = accountInfoTranslationConstants.ageGroup;

const AgeGroup = (): JSX.Element | null => {
  const { translate } = useTranslation();
  const { snackbarService } = useSnackbar();
  const { data: ageGroup, status } = useGetAgeGroupQuery({});
  const { data: uiPolicy } = useGetSettingsUiPolicyQuery();
  const { data: ageVerificationPolicy, isFetching: isAgeVerificationPolicyFetching } =
    useGetAccountInfoAgeVerificationPolicyQuery();
  const acceptDownageAvailable = ageVerificationPolicy?.acceptDownageAvailable ?? false;

  useEffect(() => {
    if (status === QueryStatus.rejected || (status === QueryStatus.fulfilled && !ageGroup)) {
      snackbarService.warning(translate(commonTranslationConstants.unknownError));
    }
  }, [ageGroup, status]);

  // TODO: Remove this useEffect once acceptDownageAvailable is fully rolled out
  useEffect(() => {
    if (isAgeVerificationPolicyFetching) {
      return;
    }

    if (acceptDownageAvailable) {
      return;
    }

    if (ageGroup?.ageVerificationDeadline) {
      const deadline = new Date(ageGroup.ageVerificationDeadline);
      const formattedDeadline = deadline.toLocaleDateString();
      snackbarService.warning(
        translate(ageGroupTranslationConstants.verifyAgeWarning, {
          ageVerificationDeadline: formattedDeadline,
        }),
      );
    }

    if (ageGroup?.isPendingWithUnknownDeadline) {
      snackbarService.warning(
        translate(ageGroupTranslationConstants.verifyAgeWarningUnknownDeadline),
      );
    }
  }, [ageGroup, acceptDownageAvailable, isAgeVerificationPolicyFetching]);

  // Read-only: the age group follows from the birthday and age checks.
  return ageGroup ? (
    <SettingsInfoRow
      idPrefix="account-info-age-group"
      label={translate(ageGroupTranslationConstants.label)}
      value={translate(ageGroup.ageGroupTranslationKey)}
      badges={
        ageGroup.isChecked && uiPolicy?.displayAgeCheckedBadge
          ? [{ label: translate(ageGroupTranslationConstants.checkedLabel) }]
          : []
      }
    />
  ) : null;
};

export default AgeGroup;
