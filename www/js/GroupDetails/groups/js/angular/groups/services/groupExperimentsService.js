import { CurrentUser, DeviceMeta, ExperimentationService } from 'Roblox';
import groupsModule from '../groupsModule';

function groupExperimentsService(groupsConstants) {
  'ngInject';

  const experimentLayers = {};
  const getExperimentLayer = async layerName => {
    if (!experimentLayers[layerName]) {
      experimentLayers[layerName] = ExperimentationService.getAllValuesForLayer(layerName);
    }

    return experimentLayers[layerName];
  };

  return {
    getLandingPageExperiment: async () => {
      const response = {
        useSearchLanding: false,
        isSearchV2: false
      };
      if (!CurrentUser.isAuthenticated) {
        return response;
      }

      try {
        const experimentConfig = await getExperimentLayer(groupsConstants.experimentLayer);

        if (experimentConfig.groupsLandingConfig) {
          const { isSearchV2, useSearchLanding } = experimentConfig.groupsLandingConfig;
          response.isSearchV2 = isSearchV2;
          response.useSearchLanding = useSearchLanding;
        }
      } catch (e) {
        /* no-op return control */
      }
      return response;
    },

    exposeLandingPageExperiment: () => {
      if (!CurrentUser.isAuthenticated) {
        return;
      }
      ExperimentationService.logLayerExposure(groupsConstants.experimentLayer);
    },

    isHidingEmptyCommunityTabsExperimentEnabled: async () => {
      if (!CurrentUser.isAuthenticated) {
        return false;
      }

      try {
        const experimentConfig = await getExperimentLayer(
          groupsConstants.socialCommunityExperimentLayer
        );

        return experimentConfig.hideEmptyCommunityTabs ?? false;
      } catch (e) {
        // no-op, return control
      }
      return false;
    },

    isGroupExperiencesRedesignExperimentEnabled: async () => {
      if (!CurrentUser.isAuthenticated) {
        return false;
      }

      try {
        const experimentConfig = await getExperimentLayer(
          groupsConstants.socialCommunityExperimentLayer
        );

        return experimentConfig?.showGroupExperiencesRedesign ?? false;
      } catch (e) {
        // no-op, return control
      }
      return false;
    },

    isGroupExperienceServersExperimentEnabled: async () => {
      if (!CurrentUser.isAuthenticated) {
        return false;
      }

      try {
        const experimentConfig = await getExperimentLayer(
          groupsConstants.aboutTabWithExperienceExperimentLayer
        );

        return experimentConfig?.showGroupExperienceServers ?? false;
      } catch (e) {
        // no-op, return control
      }
      return false;
    },

    /**
     * Call when the group About tab is shown. Logs layer exposure for enrolled users in both
     * treatment and control (same enrollment gate as `showGroupExperienceServers` on the layer),
     * but only when the viewed community has a visible linked experience.
     */
    exposeAboutTabExperiment: async hasVisibleLinkedExperience => {
      if (!CurrentUser.isAuthenticated || !hasVisibleLinkedExperience) {
        return;
      }

      try {
        const experimentConfig = await getExperimentLayer(
          groupsConstants.aboutTabWithExperienceExperimentLayer
        );

        if (
          experimentConfig != null &&
          Object.prototype.hasOwnProperty.call(experimentConfig, 'showGroupExperienceServers')
        ) {
          ExperimentationService.logLayerExposure(
            groupsConstants.aboutTabWithExperienceExperimentLayer
          );
        }
      } catch (e) {
        // no-op, return control
      }
    },

    /**
     * Call when a Communities page loads. The app's Communities redesign experiment logs its layer
     * when Communities opens: in Lua for its native pages, and here where the app shows Communities
     * as a webview. Logs in both arms, since control's Communities is this webview on desktop. Only
     * enrolled users log: both arms of the layer define `logOverviewRedesignExposure`.
     */
    exposeOverviewRedesignExperiment: async () => {
      const deviceMeta = DeviceMeta?.();
      if (!CurrentUser.isAuthenticated || !deviceMeta?.isInApp || deviceMeta.isConsole) {
        return;
      }

      try {
        const experimentConfig = await getExperimentLayer(
          groupsConstants.overviewRedesignExperimentLayer
        );

        if (
          experimentConfig != null &&
          Object.prototype.hasOwnProperty.call(experimentConfig, 'logOverviewRedesignExposure')
        ) {
          ExperimentationService.logLayerExposure(groupsConstants.overviewRedesignExperimentLayer);
        }
      } catch (e) {
        // no-op, nothing to log
      }
    },

    getCommunityStoreSortOrderExperimentVariant: async () => {
      if (!CurrentUser.isAuthenticated) {
        return 'Updated';
      }

      try {
        const experimentConfig = await getExperimentLayer(groupsConstants.storeExperimentLayer);
        ExperimentationService.logLayerExposure(groupsConstants.storeExperimentLayer);

        return experimentConfig?.communityStoreSortOrder ?? 'Updated';
      } catch (e) {
        // no-op, return control
      }
      return 'Updated';
    }
  };
}

groupsModule.factory('groupExperimentsService', groupExperimentsService);

export default groupExperimentsService;
