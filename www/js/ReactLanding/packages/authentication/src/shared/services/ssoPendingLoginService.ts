import { AccountIntegrityChallengeService } from "Roblox";
import * as http from "@rbx/core-scripts/http";
import { EnvironmentUrls } from "@rbx/environment-urls";
import { getHttpStatus, parseErrorCode } from "@rbx/authentication-common/utils/requestUtils";

const pendingLoginCompleteUrl = (): string =>
  `${EnvironmentUrls.authApi.replace(/\/+$/, "")}/v1/external/sso/pending-login/complete`;

/** Keep in sync with LoginError in Roblox.Authentication.Api.Models. */
const SSO_PENDING_LOGIN_EXPIRED = 49;
const PENDING_LOGIN_REQUEST_TIMEOUT_MS = 10000;

export type SsoPendingLoginFailure = "abandoned" | "expired" | "unavailable" | "unknown";

/**
 * Finishes a web SSO sign-in the OAuth callback stopped for the SSO login challenge. The pending
 * sign-in is an HttpOnly cookie on the auth host. The first call always answers with the
 * challenge (a 2-step verification the account passes with its passkey or security key), which the
 * http interceptor shows and answers by retrying with its headers. The retry signs the user in with
 * a cookie.
 *
 * The response's `redirectUrl` is the popup's completion page, so it isn't used: this tab already
 * knows where it is going.
 */
export const completeSsoPendingLogin = async (): Promise<void> => {
  await http.post(
    {
      url: pendingLoginCompleteUrl(),
      withCredentials: true,
      timeout: PENDING_LOGIN_REQUEST_TIMEOUT_MS,
    },
    {},
  );
};

export const getSsoPendingLoginFailure = (error: unknown): SsoPendingLoginFailure => {
  try {
    if (AccountIntegrityChallengeService.Generic.ChallengeError.matchAbandoned(error) === true)
      return "abandoned";
  } catch {
    // The challenge service isn't on this page; classify by the response instead.
  }
  if (parseErrorCode(error) === SSO_PENDING_LOGIN_EXPIRED) return "expired";
  const status = getHttpStatus(error);
  if (status === 501 || status === 503) return "unavailable";
  return "unknown";
};
