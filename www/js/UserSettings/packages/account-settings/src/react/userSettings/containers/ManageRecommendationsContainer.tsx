import { useEffect } from "react";
import { useCurrentUser } from "@rbx/www-common/user";
import {
  SettingsSurfaceError,
  type SettingsSurfaceKey,
} from "@rbx/account-settings-entry-points/settingsSurface";
import { useGetSettingsUiPolicyQuery } from "../../apis/universalAppConfigurationApi";
import SettingsSurfaceLoader from "../components/settingsSurface/SettingsSurfaceLoader";
import reloadUtils from "../utils/reloadUtils";
import { fireSettingsSurfaceIssueCounter } from "../components/settingsSurface/settingsSurfaceCounters";

/** The surface the user's own Manage Recommendations tab shows. */
export const manageRecommendationsSurfaceKey: SettingsSurfaceKey = "ManageRecommendationsPage";

/**
 * Manage Recommendations page (ANC-99), at `/my/account#!/personalized-recommendations`.
 *
 * The tab is removed when `displayManageRecommendationsTab` is off, but tabs mount before the
 * policy loads, so this also waits for the policy before loading anything.
 */
const ManageRecommendationsContainer = (): React.JSX.Element | null => {
  const { data: settingsUiPolicy } = useGetSettingsUiPolicyQuery();
  const isEnabled = Boolean(settingsUiPolicy?.displayManageRecommendationsTab);
  const userId = useCurrentUser()?.id;

  useEffect(() => {
    if (isEnabled && !userId) {
      fireSettingsSurfaceIssueCounter(manageRecommendationsSurfaceKey, "LoadFailed", "NoUser");
    }
  }, [isEnabled, userId]);

  if (!isEnabled) {
    return null;
  }
  if (!userId) {
    return (
      <SettingsSurfaceError
        className="settings-container-v2 padding-bottom-large"
        onRetry={reloadUtils.reloadPage}
      />
    );
  }

  return <SettingsSurfaceLoader surfaceKey={manageRecommendationsSurfaceKey} userId={userId} />;
};

export default ManageRecommendationsContainer;
