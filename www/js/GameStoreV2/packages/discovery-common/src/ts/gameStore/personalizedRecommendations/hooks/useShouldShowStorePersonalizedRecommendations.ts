import { useQuery } from "@tanstack/react-query";
import { callBehaviour } from "@rbx/core-scripts/guac";
import {
  SETTINGS_POLICY_FIELD,
  STORE_SURFACE_POLICY_FIELD,
} from "../personalizedRecommendationsConstants";

type AppPolicyResponse =
  | Partial<
      Record<typeof SETTINGS_POLICY_FIELD | typeof STORE_SURFACE_POLICY_FIELD, boolean | null>
    >
  | undefined;

/** True only when both fields are `true`; a missing field fails closed. */
const isStorePersonalizedRecommendationsAllowed = (policy: AppPolicyResponse): boolean => {
  if (policy?.[SETTINGS_POLICY_FIELD] !== true) {
    return false;
  }

  // 6E per-surface rollout; Access & Controls ramps it.
  if (policy[STORE_SURFACE_POLICY_FIELD] !== true) {
    return false;
  }

  return true;
};

/**
 * Whether the store shows the Personalized recommendations menu. The policy is fixed for the page
 * view, so the request is cached and not retried. False until it loads, and when it fails.
 */
export const useShouldShowStorePersonalizedRecommendations = (): boolean => {
  const { data } = useQuery({
    queryKey: ["discovery-common/game-store/app-policy"],
    queryFn: () => callBehaviour<AppPolicyResponse>("app-policy"),
    select: isStorePersonalizedRecommendationsAllowed,
    staleTime: Infinity,
    retry: false,
  });

  return data ?? false;
};
