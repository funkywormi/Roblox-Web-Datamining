import { useTranslation } from "@rbx/core-scripts/react";
import { Component } from "@rbx/profile-platform";
import ProfileCarouselWithAnalytics from "../Common/ProfileCarouselWithAnalytics";
import { Group } from "../../services/groupsService";
import useRenderGroupItem from "../../hooks/useRenderGroupItem";
import { useIsOwnProfile } from "../../hooks/useIsOwnProfile";

type CommunitiesProps = {
  groups: Group[];
};

const Communities = ({ groups }: CommunitiesProps) => {
  const { translate } = useTranslation();
  const { renderGroupItem, getItemId, onItemsImpressed, onItemClick } = useRenderGroupItem(groups);
  const isOwnProfile = useIsOwnProfile();

  return (
    <div className="profile-communities">
      <ProfileCarouselWithAnalytics
        headerTitle={translate("Heading.Groups")}
        headerHref={isOwnProfile ? "/communities/" : undefined}
        items={groups}
        onItemsImpressed={onItemsImpressed}
        onItemClick={onItemClick}
        getItemId={getItemId}
        renderItem={renderGroupItem}
        component={Component.Communities}
      />
    </div>
  );
};

export default Communities;
