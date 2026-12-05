import { useEffect, useRef } from "react";
import EVENT_CONSTANTS from "@rbx/authentication-common/constants/eventsConstants";
import { passwordValidatorErrorMessages } from "@rbx/authentication-common/constants/validationConstants";
import { signupCustomEvent, validationMessages } from "../constants/signupConstants";
import { sendAuthFormInteractionEvent } from "../services/eventService";

const {
  PasswordLowComplexity,
  PasswordTooSimilarToUsername,
  PasswordComplexity,
  PasswordBadLength,
  PasswordContainsUsernameError,
  PasswordKISAComplexity,
} = passwordValidatorErrorMessages;

// `/v2/passwords/validate` and `/v2/signup` codes reach the forms as these message keys.
const passwordReasons: Record<string, string> = {
  // Live check 6, signup 36.
  [PasswordLowComplexity]: "low_complexity",
  // Live check 7, signup 37.
  [PasswordTooSimilarToUsername]: "too_similar_to_username",
  // Live check 5 (dumb strings) and 4 (forbidden, Signup V2 only), and an all-whitespace password.
  // Signup 9 only once `classifySignupError` maps it to this key.
  [PasswordComplexity]: "too_common",
  // Signup 7, which a new account gets from the unsafe-credential check (length is checked locally
  // first), and re-entering a password signup rejected. Not a blocklist, so not `too_common`.
  [validationMessages.useDifferentPassword]: "use_different_password",
  // Checked locally before the live check, whose codes 2 and 3 the client ignores.
  [PasswordBadLength]: "too_short_or_long",
  // Checked locally. Signup 8 only once `classifySignupError` maps it to this key.
  [PasswordContainsUsernameError]: "same_as_username",
  // Korea only, checked locally.
  [PasswordKISAComplexity]: "kisa_complexity",
};

/**
 * A failing password outranks other causes, so `other` means the password was not failing.
 * Unlisted failures are `other_password`, including signup 8 and 9 while `classifySignupError`
 * maps both to `Response.InvalidPassword`.
 */
const getDisabledReason = (isDisabled: boolean, passwordErrorKey?: string | null): string => {
  if (!isDisabled) {
    return "none";
  }
  if (!passwordErrorKey) {
    return "other";
  }
  return passwordReasons[passwordErrorKey] ?? "other_password";
};

const send = (
  ctx: string,
  field: string,
  state: string,
  entered: Record<string, string | boolean>,
) => {
  try {
    const pairs = Object.entries(entered).map(([key, value]) => `${key}=${String(value)}`);
    sendAuthFormInteractionEvent(ctx, field, state, pairs.join(";"));
  } catch {
    // Telemetry must never break the signup form.
  }
};

type Options = {
  ctx: string;
  /** Whether validation holds the submit button; excludes the disable while a submit is in flight. */
  isSubmitDisabled: boolean;
  /** Message key of the password's validation failure; empty or null when it passes. */
  passwordErrorKey?: string | null;
  /**
   * The password status says failing. React 17 doesn't batch the status and message a form sets
   * after an await, so a failing status whose message hasn't committed yet is not settled.
   */
  isPasswordInvalid?: boolean;
  /** A validation the button depends on hasn't returned, so its state is not settled. */
  isValidationPending?: boolean;
  hasPasswordInput: boolean;
  isEnabled?: boolean;
};

/**
 * Sends `signupSubmitButtonState` on each settled change of the button's state or disabled reason
 * (not the state at mount), and one `signupFormExit` when the form is left without signing up.
 * The exit's `last_password_failure` is the latest settled password reason, kept after a fix.
 * The exit is sent once, at the first of hidden (mobile can discard a backgrounded tab without
 * `pagehide`), `pagehide`, or unmount. Button transitions keep being reported after it, so a user
 * who comes back to a hidden tab is still measured. A successful signup dispatches
 * `signupCustomEvent` before navigating, which silently ends both.
 */
const useSignupSubmitButtonTelemetry = ({
  ctx,
  isSubmitDisabled,
  passwordErrorKey,
  isPasswordInvalid = false,
  isValidationPending = false,
  hasPasswordInput,
  isEnabled = true,
}: Options): { markPasswordFieldReached: () => void; markSignupCompleted: () => void } => {
  const state = isSubmitDisabled ? "disabled" : "enabled";
  const reason = getDisabledReason(isSubmitDisabled, passwordErrorKey);
  const isSettled = !isValidationPending && !(isPasswordInvalid && reason === "other");
  const session = useRef({
    state,
    reason,
    reachedPassword: false,
    everEnabled: false,
    lastPasswordFailure: "none",
    hasExited: false,
    isCompleted: false,
  });
  const latest = useRef({ ctx, isEnabled });
  latest.current = { ctx, isEnabled };
  if (hasPasswordInput) {
    session.current.reachedPassword = true;
  }

  useEffect(() => {
    const current = session.current;
    if (!isSettled) {
      return;
    }
    if (state === "enabled") {
      current.everEnabled = true;
    }
    if (reason !== "none" && reason !== "other") {
      current.lastPasswordFailure = reason;
    }
    if (current.state === state && current.reason === reason) {
      return;
    }
    Object.assign(current, { state, reason });
    if (latest.current.isEnabled && !current.isCompleted) {
      send(latest.current.ctx, EVENT_CONSTANTS.field.signupSubmitButtonState, state, {
        disabled_reason: reason,
      });
    }
  }, [state, reason, isSettled]);

  useEffect(() => {
    const current = session.current;
    const endSilently = () => {
      current.isCompleted = true;
    };
    const exit = (trigger: string) => {
      if (current.isCompleted || current.hasExited) {
        return;
      }
      current.hasExited = true;
      if (latest.current.isEnabled) {
        send(latest.current.ctx, EVENT_CONSTANTS.field.signupFormExit, current.state, {
          final_disabled_reason: current.reason,
          reached_password_field: current.reachedPassword,
          ever_enabled: current.everEnabled,
          exit_trigger: trigger,
          last_password_failure: current.lastPasswordFailure,
        });
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        exit("hidden");
      }
    };
    const onPageHide = () => exit("pagehide");
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener(signupCustomEvent, endSilently);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener(signupCustomEvent, endSilently);
      exit("unmount");
    };
  }, []);

  return {
    markPasswordFieldReached: () => {
      session.current.reachedPassword = true;
    },
    markSignupCompleted: () => {
      session.current.isCompleted = true;
    },
  };
};

export default useSignupSubmitButtonTelemetry;
