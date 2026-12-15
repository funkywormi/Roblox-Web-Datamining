import React, { useMemo } from "react";
import { useTranslation } from "react-utilities";
import { useUserProfiles, UserProfileField } from "@rbx/user-profile-api-client";
import VerifiedBadgeIcon, {
  VERIFIED_BADGE_ARIA_LABEL,
  VERIFIED_BADGE_ARIA_LABEL_KEY,
} from "@rbx/www-common/components/verified-badge";
import {
  Thumbnail2d,
  ThumbnailTypes,
  ThumbnailAvatarHeadshotSize,
  ThumbnailFormat,
} from "roblox-thumbnails";
import { useGetChildFriendsQuery } from "../../../../apis/parentalControlsApi";
import { FindFriendsTypes, FindFriendsUserSort } from "../../../../../types/friendsTypes";
import { maxFriendsInCarousel } from "../../../constants/parentalControls/friendManagementConstants";
import { getProfileUrl } from "../../../constants/urlConstants";
import { PreviewList, PreviewListRow } from "../shared/PreviewListRow";

export const topFriendsPreviewCount = 3;

export const FriendsPreviewList = ({ userId }: { userId: number }): React.JSX.Element | null => {
  const { translate } = useTranslation();

  const { data: friendData } = useGetChildFriendsQuery({
    userId,
    userSort: FindFriendsUserSort.FriendScore,
    findFriendsType: FindFriendsTypes.Friends,
    limit: maxFriendsInCarousel,
  });

  const friends = useMemo(
    () => Object.values(friendData?.PageItems || {}).slice(0, topFriendsPreviewCount),
    [friendData],
  );
  const friendIds = useMemo(() => friends.map(friend => friend.id), [friends]);

  const userProfileFields = [UserProfileField.Names.CombinedName, UserProfileField.Names.Username];
  const { data: friendNames } = useUserProfiles(friendIds, userProfileFields);

  if (!friendData) {
    return null;
  }

  return (
    <PreviewList>
      {friends.map((friend, index) => {
        const userName = friendNames?.[friend.id]?.names?.username;
        return (
          <PreviewListRow
            key={friend.id}
            hasDivider={index > 0}
            href={getProfileUrl(friend.id)}
            title={friendNames?.[friend.id]?.names?.combinedName ?? ""}
            titleAccessory={
              friend.hasVerifiedBadge && (
                <VerifiedBadgeIcon
                  size="Medium"
                  titleText={translate(
                    VERIFIED_BADGE_ARIA_LABEL_KEY,
                    undefined,
                    VERIFIED_BADGE_ARIA_LABEL,
                  )}
                />
              )
            }
            metadata={userName ? `@${userName}` : undefined}
            leading={
              <span className="flex size-1000 radius-circle clip bg-shift-200">
                <Thumbnail2d
                  type={ThumbnailTypes.avatarHeadshot}
                  size={ThumbnailAvatarHeadshotSize.size150}
                  targetId={friend.id}
                  format={ThumbnailFormat.webp}
                />
              </span>
            }
          />
        );
      })}
    </PreviewList>
  );
};

export default FriendsPreviewList;
