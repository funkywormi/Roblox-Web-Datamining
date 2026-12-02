import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { useNotApprovedUIConfig } from "../providers/NotApprovedUIProvider";

type OnboardingStateResponse = {
  walletCapabilityFlags?: {
    evaluateWalletViewEligibility?: boolean;
  };
};

/**
 * A hook that checks whether the user may view their Roblox Wallet.
 * creator-wallets-api returns the Financial Policies wallet view decision as
 * `walletCapabilityFlags.evaluateWalletViewEligibility` on the onboarding state,
 * and omits it when the answer is false. In read-only mode there is no menu to link from, so the
 * request is skipped and the hook reports false.
 */
const useWalletViewEligibility = (): UseQueryResult<boolean> => {
  const { httpGet, apiGatewayUrl, readOnly } = useNotApprovedUIConfig();

  return useQuery<boolean>({
    queryKey: ["wallet-view-eligibility"],
    enabled: !readOnly,
    queryFn: async () => {
      try {
        const response = await httpGet<OnboardingStateResponse | undefined>(
          `${apiGatewayUrl}/creator-wallets/v1/self/onboarding/state`,
        );
        return response?.walletCapabilityFlags?.evaluateWalletViewEligibility === true;
      } catch (_error) {
        // If the request fails, hide the wallet link.
        return false;
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export default useWalletViewEligibility;
