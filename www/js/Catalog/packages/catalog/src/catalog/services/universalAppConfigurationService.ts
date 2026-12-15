import { type AxiosPromise } from "core-utilities";
import { callBehaviour } from "@rbx/core-scripts/guac";
import { getAppPolicy } from "@rbx/personalized-recommendations-menu";
import catalogConstants from "../constants/catalogConstants";

export type VngBuyRobuxPolicyResponse = {
  shouldShowVng: boolean;
};

export type AppPolicyBehaviorResponse = {
  EnableContinuousLoad?: unknown;
};

class UniversalAppConfigurationService {
  static getVngBuyRobuxPolicy(): Promise<VngBuyRobuxPolicyResponse> {
    return callBehaviour<VngBuyRobuxPolicyResponse>("vng-buy-robux");
  }

  // Shares the request the personalized recommendations menu makes on the same page.
  static getAppPolicy(): Promise<AppPolicyBehaviorResponse> {
    return getAppPolicy();
  }
}

export default UniversalAppConfigurationService;
