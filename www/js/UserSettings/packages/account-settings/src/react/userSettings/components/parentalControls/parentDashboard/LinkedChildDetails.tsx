import React from "react";
import { useTranslation } from "react-utilities";
import PreviewCard from "../../../../common/components/routing/PreviewCard";
import SettingsList from "../../../../common/components/routing/SettingsList";
import { TSettingsPage } from "../../../../../types/commonTypes";
import { selectChildPagesForChildUserId } from "../../../../apis/slices/childPagesSlice";
import { useAppSelector } from "../../../../redux/hooks";
import { TChildInfo } from "../../../../../types/childrenInfoTypes";
import LinkedChildCard from "./LinkedChildCard";
import PendingRequestList from "./PendingRequestPreviewList";
import FriendManagementPreview from "./FriendManagementPreview";
import ScreentimePreview from "./ScreentimePreview";
import TopGamesPreview from "./TopGamesPreview";
import parentalControlsTranslationConstants from "../../../constants/contentConstants/parentalControlsTranslationConstants";
import { useGetSettingsUiPolicyQuery } from "../../../../apis/universalAppConfigurationApi";
import { trackError } from "../../../giftRobux/observability";
import GiftRobuxErrorBoundary from "./GiftRobuxErrorBoundary";
import RobuxBalanceSection from "./RobuxBalanceSection";
import ParentSurveyWidget from "./ParentSurveyWidget";

export const LinkedChildDetails = ({
  child,
  filteredChildCategoryPages,
  shouldDisplayScreenTimeLimit,
}: {
  child: TChildInfo;
  filteredChildCategoryPages: Record<string, TSettingsPage>;
  shouldDisplayScreenTimeLimit: boolean;
}): JSX.Element => {
  const { translate } = useTranslation();
  const childPages = useAppSelector(selectChildPagesForChildUserId(child.userId));
  const { data: uiPolicy } = useGetSettingsUiPolicyQuery();

  const handleRobuxBalanceSectionError = React.useCallback(() => {
    trackError("RobuxBalanceSectionRenderError");
  }, []);

  return (
    <React.Fragment>
      <LinkedChildCard childInfo={child} />
      {childPages && (
        <React.Fragment>
          {uiPolicy?.enableParentSurveyWidget && <ParentSurveyWidget />}
          <PendingRequestList childUserId={child.userId} />

          <GiftRobuxErrorBoundary fallback={null} onError={handleRobuxBalanceSectionError}>
            <RobuxBalanceSection child={child} />
          </GiftRobuxErrorBoundary>

          <ScreentimePreview
            child={child}
            shouldDisplayScreenTimeLimit={shouldDisplayScreenTimeLimit}
          />
          <TopGamesPreview child={child} />

          {child.canParentViewChildFriends && (
            <React.Fragment>
              <FriendManagementPreview child={child} />
            </React.Fragment>
          )}

          {/* The menu also needs a row, so it doesn't render empty when every row is hidden */}
          {Object.keys(filteredChildCategoryPages).length > 0 && (
            <React.Fragment>
              <PreviewCard
                title={translate(parentalControlsTranslationConstants.settingManagement.heading)}
              >
                <SettingsList subPages={filteredChildCategoryPages} isMainMenu isGrouped />
              </PreviewCard>
            </React.Fragment>
          )}
        </React.Fragment>
      )}
    </React.Fragment>
  );
};

export default LinkedChildDetails;
