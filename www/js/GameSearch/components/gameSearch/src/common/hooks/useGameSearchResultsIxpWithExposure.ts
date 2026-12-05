import { useEffect, useRef } from "react";
import ExperimentationService from "@rbx/experimentation";

import { GAME_SEARCH_RESULTS_LAYER_NAME } from "../constants/ixpConstants";
import { getIsGameSearchSduiEnabled } from "../utils/getIsGameSearchSduiEnabled";

export const useGameSearchResultsIxpWithExposure = (): void => {
  const hasLoggedExposure = useRef(false);

  useEffect(() => {
    if (hasLoggedExposure.current || getIsGameSearchSduiEnabled() === undefined) {
      return;
    }

    hasLoggedExposure.current = true;
    ExperimentationService.getAllValuesForLayer(GAME_SEARCH_RESULTS_LAYER_NAME)
      .then(values => {
        if (Object.keys(values).length > 0) {
          ExperimentationService.logLayerExposure(GAME_SEARCH_RESULTS_LAYER_NAME);
        }
      })
      .catch(() => {
        hasLoggedExposure.current = false;
      });
  }, []);
};
