import React, { useMemo } from "react";
import { Route } from "react-router-dom";
import { useTranslation } from "react-utilities";
import { UserSetting } from "@rbx/user-settings";
import { Access } from "../../../../../types/accessManagementTypes";
import SettingCategoryPageName from "../../../../../enums/SettingCategoryPageName";
import PrivacySettingName from "../../../../../enums/privacy/PrivacySettingName";
import { useGetFeatureAccessQuery } from "../../../../apis/accessManagementApi";
import useGetSettingsAndOptions from "../../../../apis/hooks/useGetSettingsAndOptions";
import useGetSettingsAndOptionsV2 from "../../../../apis/hooks/useGetSettingsAndOptionsV2";
import { useGetSettingsUiPolicyQuery } from "../../../../apis/universalAppConfigurationApi";
import AMPFeaturesConstants from "../../../constants/AMPFeaturesConstants";
import { getAgeRatingEntry } from "../../../constants/privacy/iarcAgeRatingRegistry";
import { TSettingsPage } from "../../../../../types/commonTypes";
import SettingsList from "../../../../common/components/routing/SettingsList";
import { getTranslatedOptionValue } from "../../../constants/contentConstants/consentTranslationConstants";
import ContentMaturity from "../ContentMaturity";
import BlockedExperiences from "../BlockedExperiences";
import ApprovedExperiences from "../ApprovedExperiences";
import {
  contentRestrictionsPages,
  privacySettingCategoryPages,
} from "../../../constants/privacy/privacyConstants";
import SensitiveIssues from "../SensitiveIssues";
import PrivatePlaytestPrivacy from "../PrivatePlaytestPrivacy";

export const ContentRestrictionsRoutes = (): JSX.Element => {
  const { translate } = useTranslation();
  const [settingsAndOptions] = useGetSettingsAndOptions();
  const [settingsAndOptionsV2] = useGetSettingsAndOptionsV2();
  const { data: uiPolicy } = useGetSettingsUiPolicyQuery();
  const { data: displayBlockedExperiencesResult } = useGetFeatureAccessQuery({
    featureName: AMPFeaturesConstants.CanParentManageChildsExperiences,
  });

  const displayBlockedExperiences = displayBlockedExperiencesResult?.access === Access.Granted;
  const displayAllowedExperiences =
    displayBlockedExperiences && Boolean(uiPolicy?.isAllowedExperiencesEnabled);
  const displaySensitiveIssues = settingsAndOptions?.[UserSetting.allowSensitiveIssues];
  const displayPrivatePlaytest = settingsAndOptionsV2?.[UserSetting.privatePlaytest];
  const displayIarcAgeRating = uiPolicy?.isIarcAgeRatingEnabled;
  const iarcCurrentValue = settingsAndOptionsV2?.[UserSetting.iarcAgeRating]?.currentValue;

  // Fetch labels for current setting values
  const pagesWithCurrentValues: Record<string, TSettingsPage> = useMemo(() => {
    const result: Record<string, TSettingsPage> = {};

    (Object.keys(contentRestrictionsPages) as Array<keyof typeof contentRestrictionsPages>).forEach(
      key => {
        let currValueLabel: string | undefined;
        switch (key) {
          case PrivacySettingName.ContentMaturity:
            currValueLabel = displayIarcAgeRating
              ? getAgeRatingEntry(iarcCurrentValue)?.label
              : getTranslatedOptionValue(
                  settingsAndOptions?.[UserSetting.contentAgeRestriction]?.currentValue,
                  translate,
                );
            break;
          case PrivacySettingName.SensitiveIssues:
            currValueLabel = getTranslatedOptionValue(
              settingsAndOptions?.[UserSetting.allowSensitiveIssues]?.currentValue,
              translate,
            );
            break;
          case PrivacySettingName.PrivatePlaytest:
            currValueLabel = getTranslatedOptionValue(
              settingsAndOptionsV2?.[UserSetting.privatePlaytest]?.currentValue,
              translate,
            );
            break;
          default:
        }
        result[key] = {
          ...contentRestrictionsPages[key],
          currentValueComponent: <span>{currValueLabel}</span>,
        };
      },
    );

    if (!displayBlockedExperiences) {
      delete result[PrivacySettingName.BlockedExperiences];
    }

    if (!displayAllowedExperiences) {
      delete result[PrivacySettingName.ApprovedExperiences];
    }

    if (!displaySensitiveIssues) {
      delete result[PrivacySettingName.SensitiveIssues];
    }

    if (!displayPrivatePlaytest) {
      delete result[PrivacySettingName.PrivatePlaytest];
    }

    return result;
  }, [
    settingsAndOptions,
    settingsAndOptionsV2,
    displayBlockedExperiences,
    displayAllowedExperiences,
    displaySensitiveIssues,
    displayPrivatePlaytest,
    displayIarcAgeRating,
    iarcCurrentValue,
    translate,
  ]);

  return (
    <React.Fragment>
      <SettingsList
        subPages={pagesWithCurrentValues}
        routingPath={privacySettingCategoryPages[SettingCategoryPageName.ContentRestrictions].path}
      />
      <Route path={contentRestrictionsPages[PrivacySettingName.ContentMaturity].path}>
        <ContentMaturity />
      </Route>
      {displayBlockedExperiences && (
        <Route path={contentRestrictionsPages[PrivacySettingName.BlockedExperiences].path}>
          <BlockedExperiences />
        </Route>
      )}
      {displayAllowedExperiences && (
        <Route path={contentRestrictionsPages[PrivacySettingName.ApprovedExperiences].path}>
          <ApprovedExperiences />
        </Route>
      )}
      {displaySensitiveIssues && (
        <Route path={contentRestrictionsPages[PrivacySettingName.SensitiveIssues].path}>
          <SensitiveIssues />
        </Route>
      )}
      {displayPrivatePlaytest && (
        <Route path={contentRestrictionsPages[PrivacySettingName.PrivatePlaytest].path}>
          <PrivatePlaytestPrivacy />
        </Route>
      )}
    </React.Fragment>
  );
};

export default ContentRestrictionsRoutes;
