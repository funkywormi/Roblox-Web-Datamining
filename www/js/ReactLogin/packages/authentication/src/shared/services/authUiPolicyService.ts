import { callBehaviour } from "@rbx/core-scripts/guac";

export const appPolicyBundle = "app-policy";

export type TAppPolicyResponse = {
  ExcludeExternalIdentityLogin?: boolean;
  ExcludeExternalIdentityOtherSignInOptions?: boolean;
  IsSsoLinkCandidateEnabled?: boolean;
  /** Opts web SSO sign-ins into the SSO login challenge (an EPP account's passkey). */
  IsSsoLoginChallengeEnabled?: boolean;
};

let pendingPolicy: Promise<TAppPolicyResponse> | undefined;

// The login and signup controls read this bundle once per page; share their resolved policy.
export const getAppPolicy = (): Promise<TAppPolicyResponse> => {
  if (!pendingPolicy) {
    pendingPolicy = callBehaviour<TAppPolicyResponse>(appPolicyBundle).catch(error => {
      pendingPolicy = undefined;
      throw error;
    });
  }
  return pendingPolicy;
};
