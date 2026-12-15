import type { ClientStatus } from "../gameLaunch/api";
import type { InstallState, Outcome } from "./codec";
import type { InstallPrediction } from "./prediction";

export type Route = "wasm" | "native";

/**
 * Why a launch got no label, so it changed nothing. `error` is a matchmaking-api failure, and
 * `webPlay` means a Play on Web click unlabeled it.
 */
export type NoLabelReason =
  | "error"
  | "superseded"
  | "otherTab"
  | "aborted"
  | "closed"
  | "deepLink"
  | "webPlay";

/** `appLaunchOutcome`: what the launch observer reports when it labels a launch. */
export type LaunchOutcomeEvent = {
  outcome: Outcome;
  /** Set only when `outcome` is `no-label`. */
  noLabelReason?: NoLabelReason;
  /** The first status other than `Unknown`. */
  firstStatus?: ClientStatus;
  /** Milliseconds from the observer's start to `firstStatus`. */
  msToStatus?: number;
  /** The prediction this launch's click read, so the outcome can be scored against it. */
  predictionAtClick?: InstallState;
  generation: number;
  joinAttemptId?: string;
};

/** `installPredictionAtClick`: what the launcher reports when a Play click reads the prediction. */
export type InstallClickEvent = {
  prediction: InstallPrediction;
  /** Where the click went: `wasm` only from the magic Play button. */
  routed: Route;
  /** The launch's `joinAttemptOrigin`, or `unknown`. */
  surface: string;
  launchType: "startGame" | "deepLink";
  generation?: number;
  joinAttemptId?: string;
};

/** How the magic Play button's fallback dialog was resolved. */
export type FallbackDialogAction = "playInBrowser" | "download" | "closed";

/** `fallbackDialogAction`: what the install dialog reports when its fallback is resolved. */
export type FallbackDialogActionEvent = {
  action: FallbackDialogAction;
  /** The launch that opened the dialog, when the observer saw it. */
  generation?: number;
  joinAttemptId?: string;
};

/** Implemented by the telemetry module and set by the page host. */
export type InstallStatusTelemetry = {
  onOutcome: (outcome: LaunchOutcomeEvent) => void;
  onClick: (click: InstallClickEvent) => void;
  onFallbackDialogAction: (event: FallbackDialogActionEvent) => void;
};

const noop: InstallStatusTelemetry = {
  onOutcome: () => undefined,
  onClick: () => undefined,
  onFallbackDialogAction: () => undefined,
};

let current: InstallStatusTelemetry = noop;

/** Sets the implementation the observer and launcher report to; `null` restores the no-op. */
export const setInstallStatusTelemetry = (impl: InstallStatusTelemetry | null): void => {
  current = impl ?? noop;
};

// Telemetry must never reach the launch path, so a throwing implementation is swallowed.
const guard =
  <T>(report: (impl: InstallStatusTelemetry, event: T) => void) =>
  (event: T): void => {
    try {
      report(current, event);
    } catch {
      // Best-effort.
    }
  };

/** What the observer and launcher call. Never throws. */
export const installStatusTelemetry: InstallStatusTelemetry = {
  onOutcome: guard((impl, outcome: LaunchOutcomeEvent) => {
    impl.onOutcome(outcome);
  }),
  onClick: guard((impl, click: InstallClickEvent) => {
    impl.onClick(click);
  }),
  onFallbackDialogAction: guard((impl, event: FallbackDialogActionEvent) => {
    impl.onFallbackDialogAction(event);
  }),
};
