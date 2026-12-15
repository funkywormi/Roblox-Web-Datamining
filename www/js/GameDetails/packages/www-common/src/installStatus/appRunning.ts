import { document } from "@rbx/core-lib/browser";
import { parseInt } from "@rbx/core-lib/number";
import { recordAppRunning } from "./prediction";
import { installStatusTelemetry } from "./telemetry";

/**
 * The longest a heartbeat can be, against the server's render time, for the app to count as
 * running. Realtime writes a heartbeat at connect and then at most every 5 minutes, so this is
 * three missed beats.
 */
export const APP_RUNNING_MAX_HEARTBEAT_AGE_MS = 15 * 60 * 1000;

/** The element game-details-web-subsite renders when it ran the check. No element: not checked. */
export const APP_RUNNING_CHECK_ELEMENT_ID = "app-running-check";

export type AppRunningCheckResult = "running" | "notRunning" | "error" | "timeout";

/** `appRunningCheck`: what the page reports after applying the server's app-running check. */
export type AppRunningCheckEvent = {
  result: AppRunningCheckResult;
  /** Whether the user is in the `MagicButton` arm, the only one where the check writes. */
  inMagicButtonArm: boolean;
  latencyMs?: number;
  /** The operating system the server asked about: `Windows` or `Mac`. */
  operatingSystem?: string;
  /** Server render time minus the last heartbeat, when there is one. */
  heartbeatAgeMs?: number;
};

/** The element's values, as the server rendered them. */
type RenderedCheck = {
  outcome?: string;
  latencyMs?: number;
  operatingSystem?: string;
  lastHeartbeatTimeMs?: number;
  serverTimeMs?: number;
};

const toNumber = (value: string | undefined): number | undefined => {
  if (value == null || !/^\d+$/.test(value)) {
    return undefined;
  }
  const number = parseInt(value);
  return number != null && Number.isSafeInteger(number) ? number : undefined;
};

/** Reads the rendered check, or `null` when the server didn't run it. Never throws. */
export const readAppRunningCheck = (): RenderedCheck | null => {
  try {
    const element = document?.getElementById(APP_RUNNING_CHECK_ELEMENT_ID);
    if (element == null) {
      return null;
    }
    const data = element.dataset;
    return {
      outcome: data.outcome,
      latencyMs: toNumber(data.latencyMs),
      operatingSystem: data.operatingSystem,
      lastHeartbeatTimeMs: toNumber(data.lastHeartbeatTimeMs),
      serverTimeMs: toNumber(data.serverTimeMs),
    };
  } catch {
    return null;
  }
};

/**
 * Decides whether the app is running. The heartbeat's age is measured against the server's render
 * time, not this browser's clock, which can be minutes off.
 */
export const evaluateAppRunningCheck = (
  check: RenderedCheck,
): Omit<AppRunningCheckEvent, "inMagicButtonArm"> => {
  const base = {
    ...(check.latencyMs == null ? {} : { latencyMs: check.latencyMs }),
    ...(check.operatingSystem == null ? {} : { operatingSystem: check.operatingSystem }),
  };
  if (check.outcome === "timeout") {
    return { ...base, result: "timeout" };
  }
  if (check.outcome !== "ok") {
    return { ...base, result: "error" };
  }
  const heartbeatAgeMs =
    check.lastHeartbeatTimeMs == null || check.serverTimeMs == null
      ? undefined
      : check.serverTimeMs - check.lastHeartbeatTimeMs;
  // No heartbeat means Realtime has no connection for this user and operating system.
  const running = heartbeatAgeMs != null && heartbeatAgeMs <= APP_RUNNING_MAX_HEARTBEAT_AGE_MS;
  return {
    ...base,
    result: running ? "running" : "notRunning",
    ...(heartbeatAgeMs == null ? {} : { heartbeatAgeMs }),
  };
};

let applied = false;

/**
 * Applies the server's app-running check once per page, for the page that read the user's
 * `Website.PlayInBrowser.Desktop` arm. In the `MagicButton` arm (`inArm`), running writes
 * `installed` through {@link recordAppRunning}; anything else, and any result outside the arm,
 * leaves the cookie as it is. Every rendered check is reported as `appRunningCheck`, so its health
 * shows outside the arm too. Does nothing when the server didn't check or it was already applied.
 * Never throws.
 */
export const applyAppRunningCheck = ({ inArm }: { inArm: boolean }): void => {
  if (applied) {
    return;
  }
  const check = readAppRunningCheck();
  if (check == null) {
    return;
  }
  applied = true;
  const event = evaluateAppRunningCheck(check);
  if (inArm && event.result === "running") {
    recordAppRunning();
  }
  installStatusTelemetry.onAppRunningCheck({ ...event, inMagicButtonArm: inArm });
};
