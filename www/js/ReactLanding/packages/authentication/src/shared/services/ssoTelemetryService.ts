import { eventStreamService } from "@rbx/core-scripts/legacy/core-roblox-utilities";
import * as pubSub from "@rbx/www-common/cross-tab-communication/pubsub";
import EVENT_CONSTANTS from "@rbx/authentication-common/constants/eventsConstants";
import {
  getTraceIdFromUrl,
  STUDIO_TRACE_ID_PARAM,
} from "@rbx/authentication-common/utils/traceIdUtils";
import type { SsoProvider } from "../types/ssoTypes";
import type { SsoAttemptMetadata } from "../ssoRedirectHandoff";
import {
  authFailureReason,
  authMethod,
  authStage,
  type AuthFlowTelemetry,
  type AuthFailureReason,
  type AuthMethod,
} from "../telemetry/authFlowTelemetry";

export const ssoClientErrorReasons = {
  invalidConfig: "invalidConfig",
  popupBlocked: "popupBlocked",
  notApprovedFetchFailed: "notApprovedFetchFailed",
  usernameFetchFailed: "usernameFetchFailed",
  userIdFetchFailed: "userIdFetchFailed",
  callbackFailed: "callbackFailed",
  /** The user closed the SSO login challenge (an EPP account's passkey) before answering it. */
  loginChallengeAbandoned: "loginChallengeAbandoned",
  /** The SSO login challenge was answered but the pending sign-in didn't finish. */
  loginChallengeFailed: "loginChallengeFailed",
} as const;

export type SsoClientErrorReason =
  (typeof ssoClientErrorReasons)[keyof typeof ssoClientErrorReasons];

export const ssoTelemetryMethods: Readonly<Record<SsoProvider, AuthMethod>> = {
  google: authMethod.ssoGoogle,
  apple: authMethod.ssoApple,
};

export type SsoLinkCandidateAttempt = SsoAttemptMetadata & {
  /** The starting page's telemetry, so the outcome carries the same flow and variant as the click. */
  telemetry?: AuthFlowTelemetry;
};

export type SsoAttempt = SsoLinkCandidateAttempt & {
  telemetry: AuthFlowTelemetry;
};

const SSO_ATTEMPT_STARTED_EVENT = "ssoAttemptStarted";
const SSO_ATTEMPT_SUBSCRIBER_NAMESPACE = "ssoTelemetry";

// Only the popup flow keeps the starting page and its telemetry instance alive.
// A closed popup or failed init sends nothing back, so its attempt stays pending and is never timed.
let pendingAttempt: SsoAttempt | undefined;

const sendEventWithTraceId = (
  eventName: string,
  ctx: string,
  props: Record<string, string>,
): void => {
  const traceId = getTraceIdFromUrl();
  eventStreamService.sendEventWithTarget(eventName, ctx, {
    ...props,
    ...(traceId ? { [STUDIO_TRACE_ID_PARAM]: traceId } : {}),
  });
};

/** States share Lua's `externalIdentity.{provider}.{outcome}` shape so platforms query alike. */
const getSsoState = (provider: SsoProvider, outcome: string): string =>
  `externalIdentity.${provider}.${outcome}`;

/**
 * A newer click replaces the pending attempt, since `window.open` reuses the same popup. The
 * completion message reaches every tab, so the start is broadcast and other tabs drop theirs.
 */
export const startSsoAttempt = (
  provider: SsoProvider,
  ctx: string,
  telemetry: AuthFlowTelemetry,
  now: () => number = Date.now,
): void => {
  pendingAttempt = { provider, ctx, startedAt: now(), telemetry };
  try {
    pubSub.publish(SSO_ATTEMPT_STARTED_EVENT, String(pendingAttempt.startedAt));
  } catch {
    // Storage is blocked, so no other tab can hear the completion either.
  }
};

/** Drops this tab's pending attempt when another tab starts one. Returns the unsubscribe. */
export const watchOtherTabSsoAttempts = (): (() => void) => {
  // publish() removes the key before setting it, so other tabs also see a null payload.
  pubSub.subscribe(SSO_ATTEMPT_STARTED_EVENT, SSO_ATTEMPT_SUBSCRIBER_NAMESPACE, newValue => {
    if (newValue != null) {
      pendingAttempt = undefined;
    }
  });
  return () => pubSub.unsubscribe(SSO_ATTEMPT_STARTED_EVENT, SSO_ATTEMPT_SUBSCRIBER_NAMESPACE);
};

export const peekSsoAttempt = (): SsoAttempt | undefined => pendingAttempt;

export const takeSsoAttempt = (): SsoAttempt | undefined => {
  const attempt = pendingAttempt;
  pendingAttempt = undefined;
  return attempt;
};

const recordSsoOutcome = (
  attempt: SsoLinkCandidateAttempt | undefined,
  outcome: "success" | "failed",
  now: () => number,
  failureReason: AuthFailureReason = authFailureReason.ssoCallback,
): void => {
  if (attempt) {
    sendEventWithTraceId(EVENT_CONSTANTS.schematizedEventTypes.authOperationTiming, attempt.ctx, {
      state: getSsoState(attempt.provider, outcome),
      elapsedTime: Math.round(now() - attempt.startedAt).toString(),
    });
    const method = ssoTelemetryMethods[attempt.provider];
    if (outcome === "success") {
      attempt.telemetry?.requestSucceeded(method);
    } else {
      attempt.telemetry?.requestFailed(method, failureReason);
    }
  }
};

const endSsoAttempt = (
  outcome: "success" | "failed",
  now: () => number,
): SsoAttempt | undefined => {
  const attempt = takeSsoAttempt();
  recordSsoOutcome(attempt, outcome, now);
  return attempt;
};

export const completeSsoAttempt = (now: () => number = Date.now): SsoAttempt | undefined =>
  endSsoAttempt("success", now);

export const sendSsoClientErrorEvent = (
  ctx: string,
  provider: SsoProvider,
  reason: SsoClientErrorReason,
): void => {
  sendEventWithTraceId(EVENT_CONSTANTS.schematizedEventTypes.authClientError, ctx, {
    state: getSsoState(provider, reason),
  });
};

export type LinkCandidateEvent =
  | "impression"
  | "selection"
  | "createNew"
  | "exit"
  | "exitConfirmed"
  | "confirmSuccess"
  | "signupCompleted"
  | "signupFailed"
  | "stepUpImpression"
  | "stepUpBack"
  | `stepUp.${"Password" | "Passkey" | "EmailOtp" | "StepUpRequired" | "EmailOtpSent" | "TwoStepVerificationRequired"}`
  | `confirmFailure.${string}`;

/**
 * Confirm settles the attempt on both choices: the backend links the picked account or creates and
 * links a new one in the same request, so a 2xx confirm is the flow's end. `signupCompleted` and
 * `signupFailed` remain as non-terminal instrumentation for the post-confirm session setup (the
 * birthday upgrade and post-signup handoff), which the attempt's outcome no longer waits for.
 */
export const sendLinkCandidateEvent = (
  attempt: SsoLinkCandidateAttempt | undefined,
  event: LinkCandidateEvent,
  afterFailure = false,
): void => {
  const ctx = attempt?.ctx ?? "ssoFullTab";
  const provider = attempt?.provider ?? "unknown";
  const state = `externalIdentity.${provider}.linkCandidate.${event}`;
  try {
    if (event === "impression") attempt?.telemetry?.stepReached(authStage.awaitingChoice);
    if (event === "exitConfirmed") {
      if (afterFailure) recordSsoOutcome(attempt, "failed", Date.now, authFailureReason.unknown);
      attempt?.telemetry?.flowAbandoned(authStage.awaitingChoice);
    }
    if (event === "confirmSuccess" && attempt) {
      recordSsoOutcome(attempt, "success", Date.now);
      attempt.telemetry?.flowCompleted(ssoTelemetryMethods[attempt.provider]);
    }
    if (event === "impression" || event === "stepUpImpression") {
      sendEventWithTraceId(EVENT_CONSTANTS.schematizedEventTypes.authModalShown, ctx, {
        field: event === "impression" ? "ssoLinkCandidate" : "ssoLinkStepUp",
        state,
      });
    } else if (
      event === "stepUp.StepUpRequired" ||
      event === "stepUp.EmailOtpSent" ||
      event === "stepUp.TwoStepVerificationRequired"
    ) {
      sendEventWithTraceId(EVENT_CONSTANTS.schematizedEventTypes.authMsgShown, ctx, {
        field: "ssoLinkStepUp",
        state,
      });
    } else if (event === "signupFailed" || event.startsWith("confirmFailure.")) {
      sendEventWithTraceId(EVENT_CONSTANTS.schematizedEventTypes.authClientError, ctx, { state });
    } else if (event !== "confirmSuccess") {
      sendEventWithTraceId(EVENT_CONSTANTS.schematizedEventTypes.authButtonClick, ctx, {
        btn: `ssoLinkCandidate.${event}`,
        state,
      });
    }
  } catch {
    // Telemetry must not interrupt authentication.
  }
};

/** The opening tab took the SSO login challenge the popup handed off. */
export const sendLoginChallengeImpression = (attempt: SsoAttempt): void => {
  try {
    attempt.telemetry.stepReached(authStage.awaitingCeremony);
    sendEventWithTraceId(EVENT_CONSTANTS.schematizedEventTypes.authModalShown, attempt.ctx, {
      field: "ssoLoginChallenge",
      state: `externalIdentity.${attempt.provider}.loginChallenge.impression`,
    });
  } catch {
    // Telemetry must not interrupt authentication.
  }
};

/**
 * Settles an attempt that stopped for the SSO login challenge. A success is the sign-in; an
 * abandoned challenge is the user backing out, not a failure of the flow.
 */
export const settleLoginChallengeAttempt = (
  attempt: SsoAttempt,
  outcome: "success" | "failed" | "abandoned",
  now: () => number = Date.now,
): void => {
  try {
    if (outcome === "success") {
      recordSsoOutcome(attempt, "success", now);
      return;
    }
    if (outcome === "abandoned") {
      attempt.telemetry.flowAbandoned(authStage.awaitingCeremony);
      sendSsoClientErrorEvent(
        attempt.ctx,
        attempt.provider,
        ssoClientErrorReasons.loginChallengeAbandoned,
      );
      return;
    }
    recordSsoOutcome(attempt, "failed", now, authFailureReason.challenge);
    sendSsoClientErrorEvent(
      attempt.ctx,
      attempt.provider,
      ssoClientErrorReasons.loginChallengeFailed,
    );
  } catch {
    // Telemetry must not interrupt authentication.
  }
};

/** The callback failed, including a cancel at the provider, and sent the popup to its error page. */
export const failSsoAttempt = (now: () => number = Date.now): void => {
  const attempt = endSsoAttempt("failed", now);
  if (attempt) {
    sendSsoClientErrorEvent(attempt.ctx, attempt.provider, ssoClientErrorReasons.callbackFailed);
  }
};
