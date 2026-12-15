import { type AxiosPromise } from "core-utilities";
import { get } from "@rbx/core-scripts/http";
import experimentConstants from "../constants/experimentConstants";

export type TLCSortExperiementValues = {
  lcSortEnabled: boolean;
  refreshEnabled?: boolean;
  robuxInThumbnail?: boolean;
};

export const experimentationService = {
  getABTestEnrollment(
    projectId: number,
    layerName: string,
    parameters: string[],
  ): AxiosPromise<TLCSortExperiementValues> {
    return get(experimentConstants.url.getExperimentationValues(projectId, layerName, parameters));
  },
};
