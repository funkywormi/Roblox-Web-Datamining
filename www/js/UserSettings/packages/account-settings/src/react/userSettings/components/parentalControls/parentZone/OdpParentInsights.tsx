import React from "react";
import OdpScreentimeInsights from "./OdpScreentimeInsights";
import OdpTopFriendsInsights from "./OdpTopFriendsInsights";
import OdpTopGamesInsights from "./OdpTopGamesInsights";
import { useGetOdpChildContextQuery } from "../../../../apis/parentalControlsApi";

export const OdpParentInsights = (): JSX.Element | null => {
  const { data: odpChildContext } = useGetOdpChildContextQuery();

  const showScreentime = odpChildContext?.canParentManageChildsScreentime === true;
  const showTopFriends = odpChildContext?.canParentViewChildFriends === true;
  const showTopGames = odpChildContext?.canParentManageChildsExperiences === true;

  if (!showScreentime && !showTopFriends && !showTopGames) {
    return null;
  }

  return (
    <React.Fragment>
      {showScreentime && <OdpScreentimeInsights />}

      {showTopFriends && <OdpTopFriendsInsights />}

      {showTopGames && <OdpTopGamesInsights />}
    </React.Fragment>
  );
};

export default OdpParentInsights;
