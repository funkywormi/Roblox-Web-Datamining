import { useEffect, useState } from "react";
import { callBehaviour } from "@rbx/core-scripts/guac";
import type { PersonalizedRecommendationsSurface } from "./surfaceKeys";

/**
 * Permanent control: the user can see the Personalized recommendations settings. Backed by
 * ShouldShowManageRecommendationsSettings, the same AMP rule as the settings tab's gate, and the
 * field the EDP store and search entrypoints read.
 */
const SETTINGS_FIELD = "showInContextPersonalizedRecommendationsSettings";

/**
 * Per-surface release control for the "…" button, from the VLOP In-context Release Tracker.
 */
const RELEASE_FIELDS = {
  catalog: "showInContextPersonalizedRecommendationsMarketplaceHome",
  catalogSearch: "showInContextPersonalizedRecommendationsSearchMarketplace",
  itemDetails: "showInContextPersonalizedRecommendationsMarketplaceItemDetails",
  inventory: "showInContextPersonalizedRecommendationsInventoryRecommendations",
  avatar: "showInContextPersonalizedRecommendationsAvatarCustomize",
} as const satisfies Record<PersonalizedRecommendationsSurface, string>;

/** The `app-policy` response. Fields are unchecked, so readers compare them with `=== true`. */
export type AppPolicy = Partial<Record<string, unknown>>;

let appPolicyRequest: Promise<AppPolicy> | undefined;

/**
 * The `app-policy` behaviour, requested once per page load. Hosts that read other `app-policy`
 * fields should use this too, so the page makes one request. A failed request isn't cached, so the
 * next call (e.g. after a client-side navigation) asks again.
 */
export const getAppPolicy = (): Promise<AppPolicy> => {
  if (appPolicyRequest === undefined) {
    const request = callBehaviour<AppPolicy>("app-policy");
    appPolicyRequest = request;
    request.catch(() => {
      if (appPolicyRequest === request) {
        appPolicyRequest = undefined;
      }
    });
  }
  return appPolicyRequest;
};

const isSurfaceReleased = async (surface: PersonalizedRecommendationsSurface): Promise<boolean> => {
  try {
    const policy = await getAppPolicy();
    return policy[SETTINGS_FIELD] === true && policy[RELEASE_FIELDS[surface]] === true;
  } catch {
    return false;
  }
};

/** Clears the shared request. Tests only. */
export const resetPersonalizedRecommendationsGateForTests = (): void => {
  appPolicyRequest = undefined;
};

type GateState = {
  surface: PersonalizedRecommendationsSurface;
  isShown: boolean;
};

/**
 * Whether a surface may show the Personalized recommendations menu. Both `app-policy` fields must
 * be `true`: the permanent settings control (`SETTINGS_FIELD`) and the surface's release control
 * (`RELEASE_FIELDS`).
 *
 * False while the policy loads, when the read fails, and for a page with no surface (`undefined`).
 */
export const usePersonalizedRecommendationsGate = (
  surface: PersonalizedRecommendationsSurface | undefined,
): boolean => {
  const [state, setState] = useState<GateState>();

  useEffect(() => {
    if (surface === undefined) {
      return undefined;
    }
    let isMounted = true;
    // The menu mounts in hosts without a QueryClientProvider (avatar, catalog), so no react-query.
    // eslint-disable-next-line @rbx/promises/prefer-query-mutation, no-void -- never rejects
    void isSurfaceReleased(surface).then(isShown => {
      if (isMounted) {
        setState({ surface, isShown });
      }
    });
    return () => {
      isMounted = false;
    };
  }, [surface]);

  // The answer belongs to the surface it was read for, so a surface change hides the menu until
  // the new surface's answer arrives.
  return surface !== undefined && state?.surface === surface && state.isShown;
};
