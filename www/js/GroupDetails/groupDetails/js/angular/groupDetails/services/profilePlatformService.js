import { fetchProfilePlatform, Component, ProfileType } from '@rbx/profile-platform';
import groupModule from '../groupModule';

// What the app view keeps above the selected tab body.
const headerComponents = [
  { component: Component.CommunityProfileHeader },
  { component: Component.CoverPhoto },
  { component: Component.Actions },
  { component: Component.About },
  { component: Component.CommunityLocked }
];

function profilePlatformService() {
  'ngInject';

  function initializeProfilePlatform(
    groupId,
    isGracefulDegradationEnabled = false,
    headerOnly = false
  ) {
    const fullComponents = [
      { component: Component.CommunityProfileHeader },
      { component: Component.CoverPhoto },
      { component: Component.Actions },
      { component: Component.Videos },
      { component: Component.CommunityTabs },
      { component: Component.About },
      { component: Component.Announcements },
      { component: Component.Events },
      { component: Component.Experiences },
      { component: Component.ExperienceServers },
      { component: Component.ForumsDiscovery },
      { component: Component.Members },
      { component: Component.CommunityLocked }
    ];

    const gracefulDegradationComponents = [
      { component: Component.CommunityProfileHeader },
      { component: Component.CoverPhoto },
      { component: Component.Actions },
      { component: Component.CommunityTabs },
      { component: Component.About },
      { component: Component.Announcements },
      { component: Component.Experiences },
      { component: Component.CommunityLocked }
    ];

    let components = isGracefulDegradationEnabled ? gracefulDegradationComponents : fullComponents;
    if (headerOnly) {
      components = headerComponents;
    }

    const result = fetchProfilePlatform({
      profileId: groupId,
      profileType: ProfileType.Community,
      components,
      includeComponentOrdering: !headerOnly
    });

    return result;
  }

  function refreshProfilePlatform(groupId, components) {
    const result = fetchProfilePlatform({
      profileId: groupId,
      profileType: ProfileType.Community,
      components,
      includeComponentOrdering: false
    });

    return result;
  }

  return {
    initializeProfilePlatform,
    refreshProfilePlatform
  };
}

groupModule.factory('profilePlatformService', profilePlatformService);

export default profilePlatformService;
