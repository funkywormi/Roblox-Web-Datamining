import React, { useEffect, useRef, useState } from "react";
import { httpService } from "@rbx/core-scripts/legacy/core-utilities";
import { EnvironmentUrls } from "@rbx/environment-urls";
import { authenticatedUser } from "@rbx/core-scripts/legacy/header-scripts";
import * as pubSub from "@rbx/www-common/cross-tab-communication/pubsub";
import BirthdayComplianceModal from "@rbx/authentication-common/components/BirthdayComplianceModal";
import {
  completeSsoAttempt,
  failSsoAttempt,
  sendLinkCandidateEvent,
  sendSsoClientErrorEvent,
  ssoClientErrorReasons,
  takeSsoAttempt,
  peekSsoAttempt,
  watchOtherTabSsoAttempts,
  sendLoginChallengeImpression,
  settleLoginChallengeAttempt,
  type SsoAttempt,
  type SsoLinkCandidateAttempt,
  type SsoClientErrorReason,
} from "../services/ssoTelemetryService";
import {
  completeSsoPendingLogin,
  getSsoPendingLoginFailure,
} from "../services/ssoPendingLoginService";
import { handlePostSignup } from "../../reactLanding/utils/signupUtils";
import { getAppPolicy } from "../services/authUiPolicyService";
import { suspendPasskeyAutofill } from "../utils/passkeyAutofill";
import {
  setLinkCandidateHandlerReady,
  setLoginChallengeHandlerReady,
} from "../services/ssoRedirectService";
import { markLinkedProviderMessage } from "../services/ssoLinkUiState";
import {
  isSsoRedirectCandidateActive,
  releaseSsoRedirectCandidate,
  takeSsoRedirectCandidate,
} from "../ssoRedirectHandoff";
import {
  isSsoMessage,
  isLiveSsoHandoffMessage,
  SSO_CANCELLED_EVENT,
  SSO_CHALLENGE_REQUIRED_ACK_EVENT,
  SSO_CHALLENGE_REQUIRED_EVENT,
  SSO_COMPLETE_EVENT,
  SSO_FAILED_EVENT,
  SSO_LINK_CANDIDATE_ACK_EVENT,
  SSO_LINK_CANDIDATE_EVENT,
  type SsoLinkCandidateAckMessage,
} from "../ssoCompleteContract";
import SsoLinkCandidatePicker from "./SsoLinkCandidatePicker";
import SsoLoginChallengeErrorDialog from "./SsoLoginChallengeErrorDialog";

const SSO_COMPLETE_SUBSCRIBER_NAMESPACE = "sharedSsoComplete";

/* Source of truth is the useraccess restriction proto enum; 7 is BirthdayCompliance. */
const BIRTHDAY_COMPLIANCE_SOURCE = 7;

/* Bounds how long an abandoned attempt (popup closed, nothing sent back) can still claim a later
 * signup message. */
const SSO_SIGNUP_MAX_ATTEMPT_AGE_MS = 30 * 60 * 1000;

type NotApprovedResponse = { restriction: { source: number } | null };

type AuthenticatedUserResponse = { name: string | null };

type AuthenticatedUserIdResponse = { id: number };

/* Pre-auth pages are server-rendered without a session, so <meta name="user-data"> is empty and
 * authenticatedUser() returns null; the fresh session cookie from the popup works with
 * the users API, so the username for the birthday-compliance form is fetched instead.
 * /authenticated is blocked for moderated users, but /app-launch-info bypasses the
 * moderation filter (same endpoint the app client uses at login) and still carries name. */
const fetchAuthenticatedUsername = (): Promise<string | null> =>
  httpService
    .get<AuthenticatedUserResponse>({
      url: `${EnvironmentUrls.usersApi}/v1/users/authenticated/app-launch-info`,
      withCredentials: true,
    })
    .then(({ data }) => data.name ?? null);

/* Runs once any birthday-compliance upgrade has cleared, so the moderation filter on
 * /authenticated no longer applies. */
const fetchAuthenticatedUserId = (): Promise<string> =>
  httpService
    .get<AuthenticatedUserIdResponse>({
      url: `${EnvironmentUrls.usersApi}/v1/users/authenticated`,
      withCredentials: true,
    })
    .then(({ data }) => String(data.id));

/* Missing for login, for auth-api builds before roblox-authentication#1808, and for
 * sso-complete bundles that predate the field. */
const isSignupMessage = (data: unknown): boolean =>
  (data as { ssoType?: unknown }).ssoType === "signup";

/* `sso-type` comes from the popup's URL and the message reaches every open tab, so only the tab
 * that started this attempt treats it as a new account. */
const isRecentOwnAttempt = (attempt: SsoAttempt | undefined): attempt is SsoAttempt =>
  attempt !== undefined && Date.now() - attempt.startedAt <= SSO_SIGNUP_MAX_ATTEMPT_AGE_MS;

type SsoCompleteHandlerProps = {
  /** Leaves the host page for its validated `returnUrl`, as its password flow does. */
  navigateToDestination: () => void;
  /** Where a new SSO account lands; `handlePostSignup` marks it as a new user. */
  getSignupReturnUrl: () => string;
};

/**
 * Listens for the sso-complete popup's handoff message. On receipt, checks the user's
 * not-approved restriction: a birthday-compliance restriction renders the upgrade modal over
 * the host page, which navigates to the destination once the upgrade clears; anything else
 * navigates there right away. The popup leaves the host page loaded, so its `returnUrl` is
 * still in the query string. Also runs the same check on mount when the visitor is already
 * authenticated (e.g. the SSO completed but the upgrade never happened and the user landed
 * back on the login or signup page). A failure message from the popup's error page only
 * reports the attempt; the popup shows the error itself. When the handshake created the account,
 * leaving runs the password flow's post-signup steps instead.
 */
const SsoCompleteHandler = ({
  navigateToDestination,
  getSignupReturnUrl,
}: SsoCompleteHandlerProps): React.JSX.Element | null => {
  const [showBirthdayCompliance, setShowBirthdayCompliance] = useState(false);
  const [username, setUsername] = useState<string>();
  const [linkCandidate, setLinkCandidate] = useState<SsoLinkCandidateAttempt>();
  const leaveRef = useRef(navigateToDestination);
  const [showLoginChallengeError, setShowLoginChallengeError] = useState(false);

  const completeSignup = (attempt: SsoLinkCandidateAttempt, candidateSignup = false): void => {
    fetchAuthenticatedUserId()
      .catch(() => {
        sendSsoClientErrorEvent(
          attempt.ctx,
          attempt.provider,
          ssoClientErrorReasons.userIdFetchFailed,
        );
        return undefined;
      })
      .then(userId => handlePostSignup(getSignupReturnUrl(), userId))
      .then(() => {
        if (candidateSignup) sendLinkCandidateEvent(attempt, "signupCompleted");
      })
      .catch(error => {
        console.warn("[SsoCompleteHandler] post-signup failed:", error);
        if (candidateSignup) sendLinkCandidateEvent(attempt, "signupFailed");
        navigateToDestination();
      });
  };

  const checkNotApproved = (isInitialLoad: boolean, attempt?: SsoLinkCandidateAttempt): void => {
    const sendClientError = (reason: SsoClientErrorReason): void => {
      if (attempt) {
        sendSsoClientErrorEvent(attempt.ctx, attempt.provider, reason);
      }
    };
    httpService
      .get<NotApprovedResponse>({
        url: `${EnvironmentUrls.userModerationApi}/v2/not-approved`,
        withCredentials: true,
      })
      .then(({ data: notApproved }) => {
        if (notApproved.restriction?.source === BIRTHDAY_COMPLIANCE_SOURCE) {
          fetchAuthenticatedUsername()
            .then(fetchedUsername => {
              setUsername(fetchedUsername ?? undefined);
              setShowBirthdayCompliance(true);
            })
            .catch(() => {
              sendClientError(ssoClientErrorReasons.usernameFetchFailed);
              setShowBirthdayCompliance(true);
            });
        } else if (!isInitialLoad) {
          leaveRef.current();
        }
      })
      .catch(error => {
        sendClientError(ssoClientErrorReasons.notApprovedFetchFailed);
        console.warn("[SsoCompleteHandler] not-approved fetch failed:", error);
        if (!isInitialLoad) {
          leaveRef.current();
        }
      });
  };

  useEffect(() => {
    let mounted = true;
    let loginChallengeSubscribed = false;
    let resumePasskeyAutofill: (() => void) | undefined;

    const releaseLoginChallenge = (): void => {
      resumePasskeyAutofill?.();
      resumePasskeyAutofill = undefined;
    };

    /* The callback stopped the sign-in for the SSO login challenge (an Enhanced Protection Program
     * account's passkey) and the popup handed it here. The pending sign-in is a cookie on the auth
     * host; completing it shows the challenge through the http interceptor and, once answered,
     * signs in with a cookie. From there it leaves as a completed sign-in does. */
    const finishLoginChallenge = (attempt: SsoAttempt): void => {
      resumePasskeyAutofill = suspendPasskeyAutofill();
      sendLoginChallengeImpression(attempt);
      completeSsoPendingLogin().then(
        () => {
          releaseLoginChallenge();
          if (!mounted) return;
          settleLoginChallengeAttempt(attempt, "success");
          leaveRef.current = navigateToDestination;
          checkNotApproved(false, attempt);
        },
        (error: unknown) => {
          releaseLoginChallenge();
          if (!mounted) return;
          const failure = getSsoPendingLoginFailure(error);
          settleLoginChallengeAttempt(attempt, failure === "abandoned" ? "abandoned" : "failed");
          // Backing out of the passkey prompt leaves the user on the page to try again.
          if (failure !== "abandoned") setShowLoginChallengeError(true);
        },
      );
    };

    const subscribeLoginChallenge = (): void => {
      // Only the tab that started the attempt owns the challenge, as with link candidates.
      const claim = (): void => {
        if (resumePasskeyAutofill) return;
        const pending = peekSsoAttempt();
        if (!isRecentOwnAttempt(pending) || !mounted) return;
        try {
          pubSub.publish(
            SSO_CHALLENGE_REQUIRED_ACK_EVENT,
            JSON.stringify({ msg: SSO_CHALLENGE_REQUIRED_ACK_EVENT }),
          );
        } catch {
          // Storage can become unavailable after publication; the sender shows the error screen.
        }
        finishLoginChallenge(takeSsoAttempt() ?? pending);
      };
      pubSub.subscribe(
        SSO_CHALLENGE_REQUIRED_EVENT,
        SSO_COMPLETE_SUBSCRIBER_NAMESPACE,
        newValue => {
          if (newValue == null) return;
          try {
            if (isLiveSsoHandoffMessage(JSON.parse(newValue), SSO_CHALLENGE_REQUIRED_EVENT))
              claim();
          } catch {
            // Ignore malformed cross-tab messages.
          }
        },
      );
      loginChallengeSubscribed = true;
      setLoginChallengeHandlerReady(true);
    };

    // The initiating page checked the policy before opting in. Resume the server's
    // callback even if the new page cannot fetch policy for future attempts.
    const redirectCandidate = takeSsoRedirectCandidate();
    if (redirectCandidate) {
      setLinkCandidate(redirectCandidate);
    }

    // An authenticated visitor landing on the host page may carry an uncleared
    // birthday-compliance restriction; check without redirecting on a clean result.
    if (!isSsoRedirectCandidateActive() && authenticatedUser?.isAuthenticated) {
      checkNotApproved(true);
    }

    // The OAuth redirect chain (Google/Apple) severs window.opener (their pages set
    // Cross-Origin-Opener-Policy: same-origin), so the popup signals completion over the
    // shared localStorage pubSub (@rbx/www-common cross-tab communication) instead of
    // opener.postMessage. publish() removes the key before setting it, so
    // the removal also fires a storage event with a null payload — only a parseable
    // ssoComplete message counts.
    pubSub.subscribe(SSO_COMPLETE_EVENT, SSO_COMPLETE_SUBSCRIBER_NAMESPACE, newValue => {
      if (newValue == null) {
        return;
      }
      try {
        const message: unknown = JSON.parse(newValue);
        if (isSsoMessage(message, SSO_COMPLETE_EVENT)) {
          if (resumePasskeyAutofill) return;
          const attempt = completeSsoAttempt();
          leaveRef.current =
            isSignupMessage(message) && isRecentOwnAttempt(attempt)
              ? () => completeSignup(attempt)
              : navigateToDestination;
          checkNotApproved(false, attempt);
        }
      } catch {
        // Malformed payload; the storage write is best-effort signaling only.
      }
    });

    pubSub.subscribe(SSO_FAILED_EVENT, SSO_COMPLETE_SUBSCRIBER_NAMESPACE, newValue => {
      if (newValue == null) {
        return;
      }
      try {
        if (isSsoMessage(JSON.parse(newValue), SSO_FAILED_EVENT)) {
          failSsoAttempt();
        }
      } catch {
        // Malformed payload; the storage write is best-effort signaling only.
      }
    });

    pubSub.subscribe(SSO_CANCELLED_EVENT, SSO_COMPLETE_SUBSCRIBER_NAMESPACE, newValue => {
      if (newValue == null) {
        return;
      }
      try {
        if (isSsoMessage(JSON.parse(newValue), SSO_CANCELLED_EVENT)) {
          takeSsoAttempt();
        }
      } catch {
        // Ignore malformed storage messages.
      }
    });

    getAppPolicy().then(
      policy => {
        if (!mounted) return;
        if (policy?.IsSsoLoginChallengeEnabled === true) subscribeLoginChallenge();
        if (policy?.IsSsoLinkCandidateEnabled !== true) return;
        // Every open tab hears the delivery, but only the tab that started the attempt holds it
        // (starting one in another tab clears it here). Other tabs neither show the picker nor
        // acknowledge.
        const claim = (): void => {
          const attempt = peekSsoAttempt();
          if (!isRecentOwnAttempt(attempt)) return;
          // Acknowledge so the sender closes its popup instead of timing out to the error screen.
          const ack: SsoLinkCandidateAckMessage = { msg: SSO_LINK_CANDIDATE_ACK_EVENT };
          pubSub.publish(SSO_LINK_CANDIDATE_ACK_EVENT, JSON.stringify(ack));
          takeSsoAttempt();
          setLinkCandidate(attempt);
        };
        pubSub.subscribe(SSO_LINK_CANDIDATE_EVENT, SSO_COMPLETE_SUBSCRIBER_NAMESPACE, newValue => {
          if (newValue == null) return;
          try {
            if (isLiveSsoHandoffMessage(JSON.parse(newValue), SSO_LINK_CANDIDATE_EVENT)) claim();
          } catch {
            // Ignore malformed messages or failed ack writes; keep the attempt available for a retry.
          }
        });
        setLinkCandidateHandlerReady(true);
      },
      () => {
        // Policy is unavailable; candidate delivery and the login challenge stay off and normal
        // SSO remains the path.
      },
    );

    const stopWatchingOtherTabSsoAttempts = watchOtherTabSsoAttempts();

    return () => {
      mounted = false;
      releaseLoginChallenge();
      setLinkCandidateHandlerReady(false);
      pubSub.unsubscribe(SSO_LINK_CANDIDATE_EVENT, SSO_COMPLETE_SUBSCRIBER_NAMESPACE);
      if (loginChallengeSubscribed) {
        setLoginChallengeHandlerReady(false);
        pubSub.unsubscribe(SSO_CHALLENGE_REQUIRED_EVENT, SSO_COMPLETE_SUBSCRIBER_NAMESPACE);
      }
      pubSub.unsubscribe(SSO_COMPLETE_EVENT, SSO_COMPLETE_SUBSCRIBER_NAMESPACE);
      pubSub.unsubscribe(SSO_FAILED_EVENT, SSO_COMPLETE_SUBSCRIBER_NAMESPACE);
      pubSub.unsubscribe(SSO_CANCELLED_EVENT, SSO_COMPLETE_SUBSCRIBER_NAMESPACE);
      stopWatchingOtherTabSsoAttempts();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only subscription; the callbacks close over state setters, a ref, and the host's stable navigation props
  }, []);

  if (linkCandidate) {
    return (
      <SsoLinkCandidatePicker
        attempt={linkCandidate}
        onExit={() => {
          const wasResumed = isSsoRedirectCandidateActive();
          setLinkCandidate(undefined);
          releaseSsoRedirectCandidate();
          if (wasResumed && authenticatedUser?.isAuthenticated) {
            checkNotApproved(true);
          }
        }}
        onSuccess={createNew => {
          setLinkCandidate(undefined);
          leaveRef.current = createNew
            ? () => completeSignup(linkCandidate, true)
            : () => {
                markLinkedProviderMessage(linkCandidate.provider);
                navigateToDestination();
              };
          checkNotApproved(false, linkCandidate);
        }}
      />
    );
  }

  if (showLoginChallengeError) {
    return <SsoLoginChallengeErrorDialog onClose={() => setShowLoginChallengeError(false)} />;
  }

  if (!showBirthdayCompliance) {
    return null;
  }
  return (
    <BirthdayComplianceModal
      initialUsername={username}
      navigateAfterUpgrade={() => leaveRef.current()}
    />
  );
};

export default SsoCompleteHandler;
