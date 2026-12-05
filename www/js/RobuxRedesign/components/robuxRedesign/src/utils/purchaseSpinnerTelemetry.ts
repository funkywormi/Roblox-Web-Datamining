import { paymentFlowAnalyticsService } from "@rbx/payments/payments-flow-analytics";
import type { DeviceMeta } from "@rbx/www-common/device/types";
import { trackCounter } from "../observability";
import type { PurchaseStepOutcome } from "../types/purchaseStepOutcome";
import { getTriggerContext } from "./getTriggerContext";
import type { PurchaseHandoffSignal } from "./waitForPurchaseHandoff";

/** Where a purchase spinner attempt started. */
export type PurchaseSpinnerEntry =
  | "tap"
  | "redirectTap"
  | "consentConfirm"
  | "warningConfirm"
  | "quickPayRedirect"
  | "samsungRedirect";

/** How a purchase spinner attempt ended. */
export type PurchaseSpinnerEnd =
  | Extract<PurchaseStepOutcome["kind"], "failed" | "modal" | "superseded">
  | `handoff${Capitalize<PurchaseHandoffSignal>}`
  | "stepTimeout";

export type PurchaseSpinnerPlatform = "ios" | "android" | "otherApp" | "web";

export type PurchaseSpinnerTelemetryContext = {
  deviceMeta: DeviceMeta;
  platform: PurchaseSpinnerPlatform;
  stack: "nextjs" | "dotnet";
};

export function getPurchaseSpinnerPlatform(deviceMeta: DeviceMeta): PurchaseSpinnerPlatform {
  if (deviceMeta.isIosApp) {
    return "ios";
  }
  if (deviceMeta.isAndroidApp) {
    return "android";
  }
  if (deviceMeta.isInApp) {
    return "otherApp";
  }
  return "web";
}

const DURATION_BUCKETS = [
  { maxMs: 500, label: "0-0.5s" },
  { maxMs: 1000, label: "0.5-1s" },
  { maxMs: 2000, label: "1-2s" },
  { maxMs: 5000, label: "2-5s" },
  { maxMs: 10000, label: "5-10s" },
  { maxMs: 29999, label: "10-30s" },
] as const;

export function getPurchaseSpinnerDurationBucket(durationMs: number): string {
  return DURATION_BUCKETS.find(({ maxMs }) => durationMs <= maxMs)?.label ?? "30s";
}

export type PurchaseSpinnerEndedReport = {
  entry: PurchaseSpinnerEntry;
  end: PurchaseSpinnerEnd;
  /** From `begin` until the attempt ended. */
  durationMs: number;
  /** When the purchase left the page: what ended the wait, and how long it took. */
  handoff?: { signal: PurchaseHandoffSignal; waitMs: number };
  /** Taps while this attempt was in progress. */
  tapsWhilePending: number;
  /** The step's outcome detail: the failure reason, the modal, or where it was handed off. */
  detail?: string;
};

/**
 * Reports how a purchase spinner attempt ended: a counter for dashboards, and a payments-flow event
 * for per-purchase analysis. The event's metadata is sent with it only, so later purchase-flow
 * events don't carry it.
 */
export function reportPurchaseSpinnerEnded(
  { deviceMeta, platform, stack }: PurchaseSpinnerTelemetryContext,
  { entry, end, durationMs, handoff, tapsWhilePending, detail }: PurchaseSpinnerEndedReport,
): void {
  trackCounter("PurchaseSpinnerEnded", {
    platform,
    stack,
    entry,
    end,
    duration: getPurchaseSpinnerDurationBucket(durationMs),
  });
  if (handoff) {
    trackCounter("PurchaseSpinnerHandoffWait", {
      platform,
      stack,
      signal: handoff.signal,
      duration: getPurchaseSpinnerDurationBucket(handoff.waitMs),
    });
  }
  paymentFlowAnalyticsService.sendUserPurchaseFlowEventViaFetch({
    triggerContext: getTriggerContext(deviceMeta),
    isMidPurchaseStep: true,
    viewName: paymentFlowAnalyticsService.ENUM_VIEW_NAME.PURCHASE_SPINNER,
    purchaseEventType: paymentFlowAnalyticsService.ENUM_PURCHASE_EVENT_TYPE.VIEW_SHOWN,
    eventOnlyMetadata: {
      spinnerEntry: entry,
      spinnerEnd: end,
      spinnerDurationMs: String(Math.round(durationMs)),
      spinnerTapsWhilePending: String(tapsWhilePending),
      ...(handoff ? { spinnerHandoffWaitMs: String(Math.round(handoff.waitMs)) } : {}),
      ...(detail === undefined ? {} : { spinnerDetail: detail }),
    },
  });
}

/**
 * What arrived after a native store handoff cap (iOS or Android) ended an attempt: a signal,
 * `newTap` if the user started another attempt first, or `none` if nothing did within 30 seconds of
 * the handoff.
 */
export type PurchaseSpinnerLateSignal =
  | Extract<PurchaseHandoffSignal, "blur" | "hidden" | "pageshow">
  | "newTap"
  | "none";

export type PurchaseSpinnerLateSignalReport = {
  entry: PurchaseSpinnerEntry;
  signal: PurchaseSpinnerLateSignal;
  /** From the cap until the signal or the new attempt. Not set for `none`. */
  delayMs?: number;
};

/**
 * Reports a signal that came after a native store handoff cap ended an attempt, or that none came:
 * a counter for dashboards, and a payments-flow event to join with the purchase. Reported once per
 * capped attempt.
 */
export function reportPurchaseSpinnerLateHandoffSignal(
  { deviceMeta, platform, stack }: PurchaseSpinnerTelemetryContext,
  { entry, signal, delayMs }: PurchaseSpinnerLateSignalReport,
): void {
  trackCounter("PurchaseSpinnerLateHandoffSignal", {
    platform,
    stack,
    signal,
    delay: delayMs === undefined ? "none" : getPurchaseSpinnerDurationBucket(delayMs),
  });
  paymentFlowAnalyticsService.sendUserPurchaseFlowEventViaFetch({
    triggerContext: getTriggerContext(deviceMeta),
    isMidPurchaseStep: true,
    viewName: paymentFlowAnalyticsService.ENUM_VIEW_NAME.PURCHASE_SPINNER,
    purchaseEventType: paymentFlowAnalyticsService.ENUM_PURCHASE_EVENT_TYPE.VIEW_SHOWN,
    eventOnlyMetadata: {
      spinnerEntry: entry,
      spinnerLateSignal: signal,
      ...(delayMs === undefined ? {} : { spinnerLateSignalMs: String(Math.round(delayMs)) }),
    },
  });
}

export function reportPurchaseTapWhilePending(
  { platform, stack }: PurchaseSpinnerTelemetryContext,
  entry: PurchaseSpinnerEntry,
): void {
  trackCounter("PurchaseTapIgnoredWhilePending", { platform, stack, entry });
}

export function reportPurchaseSpinnerLateSettle({
  platform,
  stack,
}: PurchaseSpinnerTelemetryContext): void {
  trackCounter("PurchaseSpinnerLateSettle", { platform, stack });
}
