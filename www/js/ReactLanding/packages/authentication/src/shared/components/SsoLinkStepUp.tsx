import React, { useEffect, useRef, useState } from "react";
// eslint-disable-next-line import-x/no-extraneous-dependencies -- The login and landing components share the legacy challenge's React 17 runtime.
import { unmountComponentAtNode } from "react-dom";
import { AccountIntegrityChallengeService } from "Roblox";
import { Button, DialogTitle, IconButton, Link, TextInput } from "@rbx/foundation-ui";
import { useTranslations } from "@rbx/www-common/i18n";
import type { TOn2svChallengeCompletedData } from "@rbx/authentication-common/types/twoStepVerificationTypes";
import PasswordInput from "../../reactLanding/revamp/components/PasswordInput";
import { urlConstants } from "../../reactLogin/constants/loginConstants";
import { enterCodeStrings } from "../../emailVerifyCodeModal/constants/EmailVerifyCodeModalConstants";
import {
  confirmLinkCandidate,
  getEmailOtpTicket,
  getLinkCandidateError,
  getStepUpAllowedTypes,
  getTwoStepVerification,
  isPasskeySupported,
  signInWithPasskey,
  type LinkCandidateError,
  type LinkStepUp,
  type LinkStepUpFirstFactor,
  type LinkTwoStepVerification,
} from "../services/ssoLinkCandidateService";
import type { LinkCandidateEvent } from "../services/ssoTelemetryService";
import { suspendPasskeyAutofill } from "../utils/passkeyAutofill";

/** Rendered outside the picker's dialog, which hides while the 2-step modal is open. */
export const SSO_LINK_2SV_CONTAINER_ID = "sso-link-step-up-2sv-container";

const RESEND_COOLDOWN_MS = 30 * 1000;

export type StepUpAccount = { id: number; name: string; providerEmail?: string };

type StepUpMessage =
  | "IncorrectPassword"
  | "IncorrectCode"
  | "PasskeyFailed"
  | "TooManyAttempts"
  | "StepUpUnavailable"
  | "TwoStepVerificationExpired"
  | "Unknown";

type StepUpView = { kind: "methods" | "emailCode"; allowedTypes: LinkStepUpFirstFactor[] };

type StepUpSession = {
  account: StepUpAccount;
  /** Null when the policy asks for no sign-in and only the account's 2-step verification runs. */
  view: StepUpView | null;
  emailCode?: { ticket: string; sentAt: number };
  twoStep: LinkTwoStepVerification | null;
  message?: StepUpMessage;
  /** Too many attempts, or no usable proof: the step-up can only be left. */
  locked: boolean;
};

type Options = {
  twoStepContainer: React.RefObject<HTMLDivElement>;
  reportEvent: (event: LinkCandidateEvent, afterFailure?: boolean) => void;
  /** The account is linked and signed in. */
  onSuccess: () => void;
  /** A failure the step-up can't recover from; the picker shows it. */
  onFailure: (account: StepUpAccount, error: LinkCandidateError) => void;
};

export type SsoLinkStepUp = {
  session: StepUpSession | null;
  working: boolean;
  /** The picker's dialog hides while the legacy 2-step modal is on screen. */
  isTwoStepOpen: boolean;
  /**
   * Starts the step-up when a confirm for `account` answered with one of its steps. Returns false
   * when the error isn't a step-up, so the picker handles it.
   */
  start: (account: StepUpAccount, error: unknown) => boolean;
  back: () => void;
  submit: (stepUp: LinkStepUp) => void;
  signInWithPasskey: () => void;
};

const isGenericChallengeAbandoned = (error: unknown): boolean => {
  try {
    return AccountIntegrityChallengeService.Generic.ChallengeError.matchAbandoned(error) === true;
  } catch {
    return false;
  }
};

const failureMessage = (stepUp: LinkStepUp | undefined): StepUpMessage => {
  switch (stepUp?.type) {
    case "Password":
      return "IncorrectPassword";
    case "Passkey":
      return "PasskeyFailed";
    case "EmailOtp":
      return "IncorrectCode";
    case "TwoStepVerification":
      return "TwoStepVerificationExpired";
    default:
      return "Unknown";
  }
};

export const getLinkConfirmEvent = (
  code: LinkCandidateError,
  continuedStepUp: boolean,
): LinkCandidateEvent =>
  continuedStepUp &&
  (code === "StepUpRequired" || code === "EmailOtpSent" || code === "TwoStepVerificationRequired")
    ? `stepUp.${code}`
    : `confirmFailure.${code}`;

/**
 * The linking sign-in for a picked account whose confirm asked for one: a password, a passkey
 * or an email code, then the account's 2-step verification. The generic challenge a step can
 * raise is solved by the http interceptor, which retries the request itself.
 */
export const useSsoLinkStepUp = ({
  twoStepContainer,
  reportEvent,
  onSuccess,
  onFailure,
}: Options): SsoLinkStepUp => {
  const [session, setSession] = useState<StepUpSession | null>(null);
  const [working, setWorking] = useState(false);
  const inFlight = useRef(false);
  const lifecycle = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    lifecycle.current = controller;
    return () => controller.abort();
  }, []);

  // Keep WebAuthn available to step-up until confirmation and any follow-up challenge finish.
  const stepUpActive = session !== null;
  useEffect(() => {
    if (stepUpActive) return suspendPasskeyAutofill();
    return undefined;
  }, [stepUpActive]);

  // A completed 2-step challenge waits here until the session has closed the challenge, so the
  // confirm reads the current session rather than the one the render effect captured.
  const pendingTwoStep = useRef<LinkStepUp | null>(null);
  const callbacks = useRef({ reportEvent, onSuccess, onFailure });
  callbacks.current = { reportEvent, onSuccess, onFailure };

  const update = (change: (current: StepUpSession) => StepUpSession | null): void =>
    setSession(current => (current ? change(current) : current));

  /** Applies a confirm failure; returns false when it isn't part of the step-up. */
  const apply = (
    account: StepUpAccount,
    error: unknown,
    stepUp: LinkStepUp | undefined,
    current: StepUpSession | null,
  ): boolean => {
    const code = getLinkCandidateError(error);
    const base: StepUpSession = current ?? { account, view: null, twoStep: null, locked: false };
    switch (code) {
      case "StepUpRequired": {
        const types = getStepUpAllowedTypes(error);
        if (types.length === 0) return false;
        const allowedTypes = types.filter(type => type !== "Passkey" || isPasskeySupported());
        const locked = allowedTypes.length === 0;
        setSession({
          ...base,
          view: { kind: "methods", allowedTypes },
          emailCode: undefined,
          twoStep: null,
          message: locked ? "StepUpUnavailable" : undefined,
          locked,
        });
        return true;
      }
      case "EmailOtpSent": {
        const ticket = getEmailOtpTicket(error);
        if (!ticket || !current?.view) return false;
        setSession({
          ...base,
          view: { ...current.view, kind: "emailCode" },
          emailCode: { ticket, sentAt: Date.now() },
          message: undefined,
        });
        return true;
      }
      case "TwoStepVerificationRequired": {
        const twoStep = getTwoStepVerification(error);
        if (!twoStep) return false;
        setSession({ ...base, twoStep, message: undefined });
        return true;
      }
      // With no first factor on screen (2-step verification alone), the picker shows these.
      case "StepUpFailed":
      case "Unknown":
        if (!current?.view) return false;
        setSession({
          ...base,
          twoStep: null,
          message: code === "Unknown" ? "Unknown" : failureMessage(stepUp),
        });
        return true;
      case "TooManyAttempts":
      case "StepUpUnavailable":
        if (!current?.view) return false;
        setSession({ ...base, twoStep: null, message: code, locked: true });
        return true;
      default:
        return false;
    }
  };

  const submit = (stepUp: LinkStepUp): void => {
    const signal = lifecycle.current?.signal;
    if (!session || inFlight.current || !signal || signal.aborted) return;
    if (session.locked) return;
    if (stepUp.type === "EmailOtp" && stepUp.code === undefined && session.emailCode) {
      if (session.view?.kind === "methods") {
        setSession({
          ...session,
          view: { ...session.view, kind: "emailCode" },
          message: undefined,
        });
        return;
      }
      if (Date.now() < session.emailCode.sentAt + RESEND_COOLDOWN_MS) return;
    }
    const { account } = session;
    inFlight.current = true;
    setWorking(true);
    if (stepUp.type !== "TwoStepVerification") {
      callbacks.current.reportEvent(`stepUp.${stepUp.type}`);
    }
    confirmLinkCandidate({ userId: account.id, stepUp }).then(
      () => {
        inFlight.current = false;
        if (signal.aborted) return;
        setWorking(false);
        setSession(null);
        callbacks.current.reportEvent("confirmSuccess");
        callbacks.current.onSuccess();
      },
      (error: unknown) => {
        inFlight.current = false;
        if (signal.aborted) return;
        setWorking(false);
        if (isGenericChallengeAbandoned(error)) return;
        const code = getLinkCandidateError(error);
        const continuedStepUp = apply(account, error, stepUp, session);
        callbacks.current.reportEvent(getLinkConfirmEvent(code, continuedStepUp));
        if (!continuedStepUp) {
          setSession(null);
          callbacks.current.onFailure(account, code);
        }
      },
    );
  };

  const start = (account: StepUpAccount, error: unknown): boolean => {
    if (!apply(account, error, undefined, null)) return false;
    callbacks.current.reportEvent("stepUpImpression");
    return true;
  };

  const back = (): void => {
    if (inFlight.current) return;
    callbacks.current.reportEvent("stepUpBack");
    if (session?.view?.kind === "emailCode") {
      const { allowedTypes } = session.view;
      update(current => ({
        ...current,
        view: { kind: "methods", allowedTypes },
        message: current.locked ? current.message : undefined,
      }));
      return;
    }
    setSession(null);
  };

  const passkey = (): void => {
    const signal = lifecycle.current?.signal;
    if (!session || session.locked || inFlight.current || !signal || signal.aborted) return;
    inFlight.current = true;
    setWorking(true);
    update(current => ({ ...current, message: undefined }));
    signInWithPasskey(signal).then(
      stepUp => {
        inFlight.current = false;
        submit(stepUp);
      },
      (error: unknown) => {
        inFlight.current = false;
        if (signal.aborted) return;
        setWorking(false);
        if (isGenericChallengeAbandoned(error)) return;
        // Browsers also use NotAllowedError for timeouts and unavailable credentials.
        callbacks.current.reportEvent("confirmFailure.PasskeyPromptFailed");
        update(current => ({ ...current, message: "PasskeyFailed" }));
      },
    );
  };

  // The 2-step challenge renders as the legacy modal. Its completion confirms again with the
  // verification token on the ticket the server issued with the challenge.
  const twoStep = session?.twoStep ?? null;
  const accountId = session?.account.id;
  useEffect(() => {
    const container = twoStepContainer.current;
    if (!twoStep || accountId === undefined || !session || !container) return undefined;
    const { account, view } = session;
    let active = true;
    const closeTwoStep = (message?: "TwoStepVerificationExpired" | "Unknown"): void => {
      if (!active) return;
      active = false;
      if (message) {
        callbacks.current.reportEvent(
          message === "Unknown"
            ? "confirmFailure.TwoStepRenderFailed"
            : "confirmFailure.TwoStepVerificationExpired",
        );
      }
      update(current => (current.view ? { ...current, twoStep: null, message } : null));
      if (!view && message) {
        callbacks.current.onFailure(account, message === "Unknown" ? "Unknown" : "StepUpFailed");
      }
    };
    let rendered: boolean;
    try {
      const { TwoStepVerification } = AccountIntegrityChallengeService;
      rendered = TwoStepVerification.renderChallenge({
        containerId: container.id,
        userId: String(accountId),
        challengeId: twoStep.challengeId,
        actionType: TwoStepVerification.ActionType.Login,
        renderInline: false,
        shouldShowRememberDeviceCheckbox: false,
        recoveryParameters: { clientSupports2svRecovery: false },
        onChallengeCompleted: ({ verificationToken }: TOn2svChallengeCompletedData) => {
          if (!active) return;
          active = false;
          pendingTwoStep.current = {
            type: "TwoStepVerification",
            sessionToken: twoStep.stepUpTicket,
            code: verificationToken,
          };
          update(current => ({ ...current, twoStep: null }));
        },
        onChallengeInvalidated: () => closeTwoStep("TwoStepVerificationExpired"),
        onModalChallengeAbandoned: () => closeTwoStep(),
      });
    } catch {
      rendered = false;
    }
    if (!rendered) closeTwoStep("Unknown");
    return () => {
      active = false;
      unmountComponentAtNode(container);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- renders once per issued challenge
  }, [twoStep, accountId]);

  useEffect(() => {
    const stepUp = pendingTwoStep.current;
    if (!stepUp || !session || session.twoStep) return;
    pendingTwoStep.current = null;
    submit(stepUp);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the challenge closes
  }, [session]);

  return {
    session,
    working: working || pendingTwoStep.current !== null,
    isTwoStepOpen: twoStep !== null,
    start,
    back,
    submit,
    signInWithPasskey: passkey,
  };
};

type ContentProps = {
  stepUp: SsoLinkStepUp;
  providerName: string;
};

/** The step-up's dialog content, shown in the picker's dialog in place of the account list. */
export const SsoLinkStepUpContent = ({
  stepUp,
  providerName,
}: ContentProps): React.JSX.Element | null => {
  const t = useTranslations("Authentication.Login");
  const tOtp = useTranslations("Authentication.OneTimePasscode");
  const tControls = useTranslations("CommonUI.Controls");
  const tSignup = useTranslations("Authentication.SignUp");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [now, setNow] = useState(Date.now);
  const { session, working } = stepUp;
  const view = session?.view;
  const sentAt = view?.kind === "emailCode" ? session?.emailCode?.sentAt : undefined;

  useEffect(() => {
    setCode("");
  }, [sentAt]);

  useEffect(() => {
    if (sentAt === undefined) return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [sentAt]);

  if (!session || !view) return null;

  const username = `@${session.account.name}`;
  const locked = session.locked;
  const disabled = working || locked;

  const messageText = (message: StepUpMessage): string => {
    switch (message) {
      case "IncorrectPassword":
        return t("Response.IncorrectUsernamePassword");
      case "IncorrectCode":
        return t("Response.IncorrectOtpCode");
      case "PasskeyFailed":
        return t("Response.InvalidPasskeyCredential");
      case "TooManyAttempts":
        return t("Response.TooManyAttemptsPleaseWait");
      case "StepUpUnavailable":
        return t("Header.SomethingWentWrong");
      case "TwoStepVerificationExpired":
        return t("Response.SessionExpiredLoginAgain");
      default:
        return t("Message.UnknownErrorTryAgain");
    }
  };

  const message = session.message ? messageText(session.message) : undefined;
  const fieldMessage =
    session.message === "IncorrectPassword" || session.message === "IncorrectCode"
      ? message
      : undefined;
  const bannerMessage = fieldMessage ? undefined : message;

  const header = (title: string, description: string): React.JSX.Element => (
    <React.Fragment>
      <div className="sso-link-step-up-heading">
        <IconButton
          icon="icon-regular-chevron-large-left"
          ariaLabel={
            tControls.has("Action.Back")
              ? tControls("Action.Back")
              : tSignup.dynamic("Action.Back", undefined, "Back")
          }
          variant="Utility"
          size="Medium"
          isDisabled={working}
          onClick={stepUp.back}
        />
        <DialogTitle>{title}</DialogTitle>
      </div>
      <p>{description}</p>
    </React.Fragment>
  );

  const banner = bannerMessage ? (
    <p role="alert" className="sso-link-step-up-error">
      {bannerMessage}
    </p>
  ) : null;

  if (view.kind === "emailCode" && session.emailCode) {
    const { sentAt, ticket } = session.emailCode;
    const { providerEmail } = session.account;
    const resendIn = Math.max(0, Math.ceil((sentAt + RESEND_COOLDOWN_MS - now) / 1000));
    return (
      <div className="sso-link-step-up">
        {header(
          t("Label.EnterOneTimeCode"),
          providerEmail
            ? t("Description.EnterOneTimeCodeHelpV2", { email: providerEmail })
            : t("Description.EnterOneTimeCodeHelp"),
        )}
        {banner}
        <form
          className="sso-link-step-up-form"
          noValidate
          onSubmit={event => {
            event.preventDefault();
            if (code === "" || disabled) return;
            stepUp.submit({ type: "EmailOtp", sessionToken: ticket, code });
          }}
        >
          <TextInput
            size="Medium"
            label={tOtp(enterCodeStrings.CodePlaceholder)}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            isDisabled={disabled}
            error={fieldMessage}
            onChange={event => setCode(event.target.value.replace(/\D/g, ""))}
          />
          <Button
            type="submit"
            variant="Emphasis"
            size="Medium"
            isDisabled={disabled || code === ""}
            isLoading={working}
          >
            {tOtp(enterCodeStrings.Continue)}
          </Button>
          <Button
            type="button"
            variant="Standard"
            size="Medium"
            isDisabled={disabled || resendIn > 0}
            onClick={() => stepUp.submit({ type: "EmailOtp" })}
          >
            {resendIn > 0
              ? `${tOtp(enterCodeStrings.CodeSent)} (${resendIn})`
              : tOtp(enterCodeStrings.Resend)}
          </Button>
        </form>
      </div>
    );
  }

  const title = t.dynamic(
    "Header.SignInToAddProvider",
    { provider: providerName },
    `Sign in to add ${providerName}`,
  );
  const types = view.allowedTypes;
  const hasPassword = types.includes("Password");
  const others = types.filter(type => type !== "Password");

  const factorButton = (type: LinkStepUpFirstFactor): React.JSX.Element | null => {
    if (type === "Passkey") {
      return (
        <Button
          key={type}
          variant="Standard"
          size="Medium"
          icon="icon-regular-key"
          isDisabled={disabled}
          onClick={stepUp.signInWithPasskey}
        >
          {t("Action.UsePasskey")}
        </Button>
      );
    }
    if (type === "EmailOtp") {
      return (
        <Button
          key={type}
          variant="Standard"
          size="Medium"
          icon="icon-regular-envelope"
          isDisabled={disabled}
          onClick={() => stepUp.submit({ type: "EmailOtp" })}
        >
          {t("Action.EmailACode")}
        </Button>
      );
    }
    return null;
  };

  const divider = (
    <div className="sso-link-step-up-divider" aria-hidden="true">
      <span>{t("Label.OR", undefined, "OR")}</span>
    </div>
  );

  if (hasPassword) {
    return (
      <div className="sso-link-step-up">
        {header(
          title,
          t.dynamic(
            "Description.EnterPassword",
            { username },
            `Enter the password for ${username}.`,
          ),
        )}
        {banner}
        <form
          className="sso-link-step-up-form"
          noValidate
          onSubmit={event => {
            event.preventDefault();
            if (password === "" || disabled) return;
            stepUp.submit({ type: "Password", code: password });
          }}
        >
          <PasswordInput
            id="sso-link-step-up-password"
            name="password"
            label={t("Label.Password", undefined, "Password")}
            placeholder={t("Label.Password")}
            autoComplete="current-password"
            autoFocus
            reserveErrorSpace={false}
            value={password}
            isDisabled={disabled}
            error={fieldMessage}
            onChange={setPassword}
          />
          <Button
            type="submit"
            variant="Emphasis"
            size="Medium"
            isDisabled={disabled || password === ""}
            isLoading={working}
          >
            {t("Action.SignIn", undefined, "Sign in")}
          </Button>
        </form>
        <Link
          className="sso-link-step-up-forgot"
          href={urlConstants.forgotCredentialsUrl}
          target="_blank"
          rel="noreferrer"
          isExternal={false}
          size="Small"
          color="Standard"
          underline="always"
        >
          {t("Action.ForgotPasswordOrUsernameQuestion")}
        </Link>
        {others.length > 0 && (
          <React.Fragment>
            {divider}
            <div className="sso-link-step-up-methods">{others.map(factorButton)}</div>
          </React.Fragment>
        )}
      </div>
    );
  }

  const [first, ...rest] = others;
  return (
    <div className="sso-link-step-up">
      {header(
        title,
        t.dynamic(
          "Description.ChooseSignInMethod",
          { username },
          `Choose a way to sign in to ${username}.`,
        ),
      )}
      {banner}
      {first === undefined ? null : (
        <div className="sso-link-step-up-methods">{factorButton(first)}</div>
      )}
      {rest.length > 0 && (
        <React.Fragment>
          {divider}
          <div className="sso-link-step-up-methods">{rest.map(factorButton)}</div>
        </React.Fragment>
      )}
    </div>
  );
};
