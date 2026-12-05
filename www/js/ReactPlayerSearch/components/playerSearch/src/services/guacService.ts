import { callBehaviour } from "@rbx/core-scripts/guac";
import { getGuac } from "./robloxGlobals";

export type RenamePolicyResult = {
  renameFriendsToConnections: boolean;
};

type AppPolicyResponse = {
  showInContextPersonalizedRecommendationsSettings?: boolean;
  showInContextPersonalizedRecommendationsSearchOmnisearchPeople?: boolean;
};

/**
 * Whether the Personalized recommendations entry point shows on user search. Matches the Lua
 * Omnisearch People surface: the global settings policy and the surface's own policy must both be
 * true.
 */
export const getShowPersonalizedRecommendationsEntryPoint = async (): Promise<boolean> => {
  const policy = await callBehaviour<AppPolicyResponse>("app-policy");

  return (
    policy.showInContextPersonalizedRecommendationsSettings === true &&
    policy.showInContextPersonalizedRecommendationsSearchOmnisearchPeople === true
  );
};

const hasRenameFlag = (
  value: unknown,
): value is {
  connectionsToFriendsRenameEnabled?: boolean;
} => {
  return typeof value === "object" && value !== null;
};

export const getWebFriendsRenamePolicies = async (): Promise<RenamePolicyResult> => {
  const guac = getGuac();

  if (!guac?.callBehaviour) {
    return { renameFriendsToConnections: false };
  }

  try {
    const response = await guac.callBehaviour("web-rename-friends");

    return {
      renameFriendsToConnections: !(hasRenameFlag(response)
        ? (response.connectionsToFriendsRenameEnabled ?? false)
        : false),
    };
  } catch {
    return { renameFriendsToConnections: false };
  }
};
