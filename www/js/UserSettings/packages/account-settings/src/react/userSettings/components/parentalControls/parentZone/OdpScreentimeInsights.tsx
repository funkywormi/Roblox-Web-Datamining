import { authenticatedUser } from "header-scripts";
import { useTranslation } from "react-utilities";
import PreviewCard from "../../../../common/components/routing/PreviewCard";
import ScreentimeChart from "../shared/ScreentimeChart";
import { parentZonePages } from "../../../constants/parentalControls/parentZonePages";
import parentalControlsTranslationConstants from "../../../constants/contentConstants/parentalControlsTranslationConstants";
import { btnClickOdpScreentimeInsights } from "../../../services/eventServices/odpFamilyEventService";
import { useGetParentInfoQuery } from "../../../../apis/parentalControlsApi";

// Screen time insights for on-device parent zone
export const OdpScreentimeInsights = (): JSX.Element => {
  const { translate } = useTranslation();
  const { data: parentInfo } = useGetParentInfoQuery();

  return (
    <PreviewCard
      title={translate(parentalControlsTranslationConstants.parentalControlsScreentime.heading)}
      linkText={translate(parentalControlsTranslationConstants.parentalControlsScreentime.manage)}
      linkPath={parentZonePages.screentimeManagementPage.path}
      onClick={() => btnClickOdpScreentimeInsights(parentInfo?.parents)}
    >
      {/* An on-device parent is signed in on the child's account, so this reads the current user. */}
      <ScreentimeChart userId={authenticatedUser.id!} isCard />
    </PreviewCard>
  );
};

export default OdpScreentimeInsights;
