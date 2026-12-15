import { useCallback, useEffect, useRef } from "react";
import EVENT_CONSTANTS from "@rbx/authentication-common/constants/eventsConstants";
import { isSsoRedirectCandidateActive } from "../../../shared/ssoRedirectHandoff";
import { sendSignupAbandonmentEvent } from "../../services/eventService";
import useSignUpContainerV2State, {
  SignUpV2Operation,
  SignUpV2Step,
} from "../state/signUpContainerV2State";
import {
  authStage,
  AuthFlowTelemetry,
  AuthStage,
} from "../../../shared/telemetry/authFlowTelemetry";

const getAbandonmentState = (step: SignUpV2Step, operation: SignUpV2Operation): string => {
  const { abandoned } = EVENT_CONSTANTS.state.signUpV2;
  if (operation === SignUpV2Operation.CreatingPasskey) {
    return abandoned.awaitingCeremony;
  }
  if (step === SignUpV2Step.AddAuthMethod) {
    return abandoned.awaitingChoice;
  }
  return abandoned.formIncomplete;
};

const getAbandonmentStage = (step: SignUpV2Step, operation: SignUpV2Operation): AuthStage => {
  if (operation === SignUpV2Operation.CreatingPasskey) {
    return authStage.awaitingCeremony;
  }
  if (step === SignUpV2Step.AddAuthMethod) {
    return authStage.awaitingChoice;
  }
  return authStage.formIncomplete;
};

export type SignupAbandonmentStep = { state: string; stage: AuthStage };

const getSignUpV2AbandonmentStep = (): SignupAbandonmentStep => {
  const { step, operation } = useSignUpContainerV2State.getState();
  return {
    state: getAbandonmentState(step, operation),
    stage: getAbandonmentStage(step, operation),
  };
};

export type SignupAbandonmentBeaconOptions = {
  isEnabled?: boolean;
  /** Read when the beacon fires. Defaults to the Signup V2 step and operation. */
  getAbandonmentStep?: () => SignupAbandonmentStep;
  /** The event's context, so a form on another page is tagged with that page's context. */
  eventContext?: string;
};

/**
 * Reports that the signup page was left before signup completed.
 *
 * `visibilitychange` covers backgrounding, so a tab switch also counts and
 * sessions that later succeed must be excluded when counting true abandonment.
 * `pagehide` additionally covers closing the tab and navigating away, which
 * backgrounding alone misses. Neither fires when a desktop window is minimized.
 *
 * Belongs in whichever component owns *every* path that can complete signup: a
 * success that does not call `markSignupCompleted` is reported as abandonment.
 */
const useSignupAbandonmentBeacon = (
  telemetry?: AuthFlowTelemetry,
  {
    isEnabled = true,
    getAbandonmentStep = getSignUpV2AbandonmentStep,
    eventContext = EVENT_CONSTANTS.context.schematizedSignupForm,
  }: SignupAbandonmentBeaconOptions = {},
): { markSignupCompleted: () => void } => {
  const hasReportedRef = useRef(false);
  const isCompletedRef = useRef(false);

  const markSignupCompleted = useCallback((): void => {
    isCompletedRef.current = true;
  }, []);

  const reportAbandonment = (): void => {
    if (
      !isEnabled ||
      isCompletedRef.current ||
      hasReportedRef.current ||
      isSsoRedirectCandidateActive()
    ) {
      return;
    }
    hasReportedRef.current = true;
    // Read at fire time, so it reports the stage the user is at, not the one at mount.
    const { state, stage } = getAbandonmentStep();
    sendSignupAbandonmentEvent(eventContext, state);
    telemetry?.flowAbandoned(stage);
  };
  // The listeners and the unmount effect run one closure, so they always use the latest props.
  const reportAbandonmentRef = useRef(reportAbandonment);
  useEffect(() => {
    reportAbandonmentRef.current = reportAbandonment;
  });

  useEffect(() => {
    const reportIfHidden = (): void => {
      if (document.visibilityState === "hidden") {
        reportAbandonmentRef.current();
      }
    };
    const reportOnPageHide = (): void => reportAbandonmentRef.current();

    document.addEventListener("visibilitychange", reportIfHidden);
    // Unguarded: the page can be torn down while still reported as visible.
    window.addEventListener("pagehide", reportOnPageHide);
    return () => {
      document.removeEventListener("visibilitychange", reportIfHidden);
      window.removeEventListener("pagehide", reportOnPageHide);
    };
  }, []);

  // Reports when the form unmounts. On `/CreateAccount` that only happens on page unload, which
  // runs no cleanups. A separate effect with no dependencies, so a changed prop cannot report.
  useEffect(() => () => reportAbandonmentRef.current(), []);

  return { markSignupCompleted };
};

export default useSignupAbandonmentBeacon;
