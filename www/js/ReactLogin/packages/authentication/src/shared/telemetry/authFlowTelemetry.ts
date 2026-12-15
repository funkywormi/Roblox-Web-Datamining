import { createFireTelemetryHistogram } from "@rbx/web-telemetry/v2/histogram";
import { observabilityRegistry, trackCounter } from "../../observability";

export const authFlow = {
  login: "login",
  signup: "signup",
} as const;

export type AuthFlow = (typeof authFlow)[keyof typeof authFlow];

export const authSource = {
  legacy: "legacy",
  signupV2: "signupV2",
  preAuthLandingModal: "preAuthLandingModal",
} as const;

export type AuthSource = (typeof authSource)[keyof typeof authSource];

export const authVariant = {
  control: "control",
  passwordFirst: "passwordFirst",
  passkeyFirst: "passkeyFirst",
  foundationControl: "foundationControl",
  refreshSsoDialog: "refreshSsoDialog",
  refreshSsoInline: "refreshSsoInline",
} as const;

export type AuthVariant = (typeof authVariant)[keyof typeof authVariant];

export const authLayout = {
  web: "web",
  mobileWeb: "mobileWeb",
} as const;

export type AuthLayout = (typeof authLayout)[keyof typeof authLayout];

export const authMethod = {
  unspecified: "unspecified",
  password: "password",
  passkey: "passkey",
  otp: "otp",
  authToken: "authToken",
  magicLink: "magicLink",
  ssoGoogle: "ssoGoogle",
  ssoApple: "ssoApple",
} as const;

export type AuthMethod = (typeof authMethod)[keyof typeof authMethod];

export const authNextStep = {
  complete: "complete",
  twoStep: "twoStep",
  identityVerification: "identityVerification",
} as const;

export type AuthNextStep = (typeof authNextStep)[keyof typeof authNextStep];

export const authFailureReason = {
  clientValidation: "clientValidation",
  credentials: "credentials",
  captcha: "captcha",
  challenge: "challenge",
  accountRestriction: "accountRestriction",
  passkeyBind: "passkeyBind",
  rateLimited: "rateLimited",
  network: "network",
  server: "server",
  ssoCallback: "ssoCallback",
  unknown: "unknown",
} as const;

export type AuthFailureReason = (typeof authFailureReason)[keyof typeof authFailureReason];

export const authStage = {
  form: "form",
  addAuthMethod: "addAuthMethod",
  awaitingCeremony: "awaitingCeremony",
  awaitingChoice: "awaitingChoice",
  formIncomplete: "formIncomplete",
} as const;

export type AuthStage = (typeof authStage)[keyof typeof authStage];

export const authTelemetryCounters = {
  pageMounted: "PageMounted",
  formReady: "FormReady",
  primaryActionClicked: "PrimaryActionClicked",
  submissionBlocked: "SubmissionBlocked",
  requestStarted: "RequestStarted",
  requestSucceeded: "RequestSucceeded",
  requestFailed: "RequestFailed",
  stepReached: "StepReached",
  flowCompleted: "FlowCompleted",
  flowAbandoned: "FlowAbandoned",
} as const;

export const authTelemetryHistograms = {
  requestDurationMs: "RequestDurationMs",
  flowCompletionDurationMs: "FlowCompletionDurationMs",
} as const;

export type AuthFlowTelemetry = {
  pageMounted: () => void;
  formReady: (primaryActionEnabled?: boolean) => void;
  primaryActionClicked: (method: AuthMethod) => void;
  submissionBlocked: (method: AuthMethod, reason: AuthFailureReason) => void;
  requestStarted: (method: AuthMethod, isUserInitiated?: boolean) => void;
  requestSucceeded: (method: AuthMethod, nextStep?: AuthNextStep) => void;
  requestFailed: (method: AuthMethod, reason: AuthFailureReason) => void;
  stepReached: (stage: AuthStage) => void;
  flowCompleted: (method: AuthMethod) => void;
  flowAbandoned: (stage: AuthStage) => void;
};

export type AuthFlowTelemetryConfig = {
  flow: AuthFlow;
  source: AuthSource;
  /** A resolver is read on first use, for variants that depend on page state at runtime. */
  variant?: AuthVariant | (() => AuthVariant | undefined);
  layout?: AuthLayout;
  now?: () => number;
};

type BaseAttributes = {
  flow: AuthFlow;
  source: AuthSource;
  variant: AuthVariant | "unspecified";
  layout: AuthLayout;
};

/* SSO settles in a popup that can outlive other requests on the page, so it stays off the shared
 * request timer; its duration is reported to Event Stream instead. */
const untimedRequestMethods: ReadonlySet<AuthMethod> = new Set([
  authMethod.ssoGoogle,
  authMethod.ssoApple,
]);

const fireHistogram = createFireTelemetryHistogram(observabilityRegistry.featureName, {});

const suppressTelemetryFailure = (send: () => void): void => {
  try {
    send();
  } catch {
    // Telemetry must never interrupt authentication.
  }
};

export const createAuthFlowTelemetry = ({
  flow,
  source,
  variant,
  layout = authLayout.web,
  now = Date.now,
}: AuthFlowTelemetryConfig): AuthFlowTelemetry => {
  let attributes: { base: BaseAttributes; histogram: Record<string, string> } | undefined;
  const getAttributes = () => {
    if (!attributes) {
      const resolvedVariant = typeof variant === "function" ? variant() : variant;
      attributes = {
        base: { flow, source, variant: resolvedVariant ?? "unspecified", layout },
        // Histograms are not tracked by the framework; retain their existing labels.
        histogram: { flow, source, ...(resolvedVariant ? { variant: resolvedVariant } : {}) },
      };
    }
    return attributes;
  };
  let flowStartedAt: number | undefined;
  let requestStartedAt: number | undefined;
  let requestIsUserInitiated = true;
  let isFlowCompleted = false;

  const recordDuration = (
    name: (typeof authTelemetryHistograms)[keyof typeof authTelemetryHistograms],
    startedAt: number | undefined,
    method: AuthMethod,
    attributes?: Record<string, boolean>,
  ): void => {
    if (startedAt === undefined) {
      return;
    }
    suppressTelemetryFailure(() => {
      fireHistogram(
        name,
        { ...getAttributes().histogram, method, ...attributes },
        Math.max(0, now() - startedAt),
      );
    });
  };

  /** Ends the timed request and returns whether it was user initiated. */
  const settleRequest = (method: AuthMethod): boolean => {
    if (untimedRequestMethods.has(method)) {
      return true;
    }
    recordDuration(authTelemetryHistograms.requestDurationMs, requestStartedAt, method, {
      isUserInitiated: requestIsUserInitiated,
    });
    requestStartedAt = undefined;
    return requestIsUserInitiated;
  };

  return {
    pageMounted: () => {
      flowStartedAt = now();
      isFlowCompleted = false;
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.pageMounted, getAttributes().base),
      );
    },
    formReady: (primaryActionEnabled = true) => {
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.formReady, {
          ...getAttributes().base,
          primaryActionEnabled: String(primaryActionEnabled),
        }),
      );
    },
    primaryActionClicked: method => {
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.primaryActionClicked, {
          ...getAttributes().base,
          method,
        }),
      );
    },
    submissionBlocked: (method, reason) => {
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.submissionBlocked, {
          ...getAttributes().base,
          method,
          reason,
        }),
      );
    },
    requestStarted: (method, isUserInitiated = true) => {
      if (!untimedRequestMethods.has(method)) {
        requestStartedAt = now();
        requestIsUserInitiated = isUserInitiated;
      }
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.requestStarted, {
          ...getAttributes().base,
          method,
          isUserInitiated: String(isUserInitiated),
        }),
      );
    },
    requestSucceeded: (method, nextStep = authNextStep.complete) => {
      const isUserInitiated = settleRequest(method);
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.requestSucceeded, {
          ...getAttributes().base,
          method,
          nextStep,
          isUserInitiated: String(isUserInitiated),
        }),
      );
    },
    requestFailed: (method, reason) => {
      const isUserInitiated = settleRequest(method);
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.requestFailed, {
          ...getAttributes().base,
          method,
          reason,
          isUserInitiated: String(isUserInitiated),
        }),
      );
    },
    stepReached: stage => {
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.stepReached, { ...getAttributes().base, stage }),
      );
    },
    flowCompleted: method => {
      if (isFlowCompleted) {
        return;
      }
      recordDuration(authTelemetryHistograms.flowCompletionDurationMs, flowStartedAt, method);
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.flowCompleted, { ...getAttributes().base, method }),
      );
      isFlowCompleted = true;
    },
    flowAbandoned: stage => {
      if (isFlowCompleted) {
        return;
      }
      suppressTelemetryFailure(() =>
        trackCounter(authTelemetryCounters.flowAbandoned, { ...getAttributes().base, stage }),
      );
    },
  };
};
