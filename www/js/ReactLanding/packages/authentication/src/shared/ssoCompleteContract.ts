/**
 * The contract between the sso-complete popup (components/ssoComplete) and the login/signup
 * page (SsoCompleteHandler) that opened it. Messages travel over the shared localStorage pubSub
 * (@rbx/www-common cross-tab communication); each event name is also its payload's `msg`.
 */

/** The popup finished SSO and the session cookie is set. */
export const SSO_COMPLETE_EVENT = "ssoComplete" as const;

/**
 * The popup landed on the SSO error status. A separate event, not a status on ssoComplete, so
 * login pages without the listener don't treat a failure as sign-in.
 */
export const SSO_FAILED_EVENT = "ssoFailed" as const;

/**
 * The provider identity matches existing accounts, so the opening tab shows the picker. A
 * separate event, not a status on ssoComplete, so login pages without the listener don't treat a
 * link candidate as sign-in.
 */
export const SSO_LINK_CANDIDATE_EVENT = "ssoLinkCandidate" as const;

/**
 * The opening tab took the link-candidate delivery, which stops the popup's timeout. There is no
 * per-delivery correlation and no ownership lock.
 */
export const SSO_LINK_CANDIDATE_ACK_EVENT = "ssoLinkCandidateAck" as const;

/** Whether the handshake created the account; `null` when auth-api didn't say. */
export type SsoType = "signup" | "login";

export type SsoCompleteMessage = {
  msg: typeof SSO_COMPLETE_EVENT;
  state: string | null;
  ssoType: SsoType | null;
};

export type SsoFailedMessage = { msg: typeof SSO_FAILED_EVENT };

/** The sender and receiver share a deadline so delayed deliveries cannot claim an expired handoff. */
export const SSO_LINK_CANDIDATE_ACK_TIMEOUT_MS = 5000;

export type SsoLinkCandidateMessage = {
  msg: typeof SSO_LINK_CANDIDATE_EVENT;
  expiresAt: number;
};

export type SsoLinkCandidateAckMessage = { msg: typeof SSO_LINK_CANDIDATE_ACK_EVENT };

/** Whether a parsed pubSub payload carries the given event's `msg`. */
export const isSsoMessage = (data: unknown, msg: string): boolean =>
  typeof data === "object" && data !== null && (data as { msg?: unknown }).msg === msg;

export const isLiveSsoLinkCandidateMessage = (data: unknown): data is SsoLinkCandidateMessage => {
  if (!isSsoMessage(data, SSO_LINK_CANDIDATE_EVENT)) return false;
  const { expiresAt } = data as { expiresAt?: unknown };
  return typeof expiresAt === "number" && Number.isFinite(expiresAt) && expiresAt > Date.now();
};
