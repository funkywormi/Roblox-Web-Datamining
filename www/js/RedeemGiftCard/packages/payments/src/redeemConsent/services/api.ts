import type { AxiosResponse } from "axios";
import { get } from "@rbx/core-scripts/http";
import { EnvironmentUrls } from "@rbx/environment-urls";

type LocalCreditRedemptionConsent = {
  needConsent: boolean;
};

export const getLocalCreditRedemptionConsentConfig = () => ({
  withCredentials: true,
  url: `${EnvironmentUrls.apiGatewayUrl}/gift-card/v1/get-local-credit-redemption-consent`,
});

export const getLocalCreditRedemptionConsent = async (): Promise<
  AxiosResponse<LocalCreditRedemptionConsent>
> => {
  const urlConfig = getLocalCreditRedemptionConsentConfig();
  return get<LocalCreditRedemptionConsent>(urlConfig);
};
