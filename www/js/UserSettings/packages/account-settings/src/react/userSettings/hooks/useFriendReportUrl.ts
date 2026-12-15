import { useMemo } from "react";
import { CurrentUser } from "Roblox";
import { getAbuseReportRevampUrl } from "../constants/urlConstants";

// The report is filed by whoever is signed in, which is the parent on a remote dashboard and the
// child on their own device.
const useFriendReportUrl = (friendId: number): string => {
  return useMemo(
    () =>
      getAbuseReportRevampUrl({
        targetId: String(friendId),
        submitterId: CurrentUser.userId,
        abuseVector: "userprofile",
      }),
    [friendId],
  );
};

export default useFriendReportUrl;
