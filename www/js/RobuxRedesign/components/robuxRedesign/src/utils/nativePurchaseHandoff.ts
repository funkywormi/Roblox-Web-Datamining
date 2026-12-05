import { paymentFlowAnalyticsService } from "@rbx/payments/payments-flow-analytics";
import type { DeviceMeta } from "@rbx/www-common/device/types";

import { trackCounter } from "../observability";
import { getRobloxAppMinorVersion } from "./appVersion";
import { getTriggerContext } from "./getTriggerContext";
import {
  watchNativePurchaseHandoff,
  type NativePurchaseHiddenResult,
  type NativePurchaseUiShownResult,
} from "./watchNativePurchaseHandoff";

const NATIVE_PURCHASE_UI_SHOWN_BUCKETS = [
  { maxMs: 1000, label: "0-1s" },
  { maxMs: 2000, label: "1-2s" },
  { maxMs: 5000, label: "2-5s" },
  { maxMs: 10000, label: "5-10s" },
  { maxMs: 30000, label: "10-30s" },
] as const;

export type NativePurchaseUiShownBucket =
  | (typeof NATIVE_PURCHASE_UI_SHOWN_BUCKETS)[number]["label"]
  | "timeout";

const NATIVE_PURCHASE_TAP_COUNT_BUCKETS = [
  { max: 1, label: "1" },
  { max: 2, label: "2" },
  { max: 3, label: "3" },
] as const;

export type NativePurchaseTapCountBucket =
  | (typeof NATIVE_PURCHASE_TAP_COUNT_BUCKETS)[number]["label"]
  | "4+";

type NativePurchaseContext = {
  appMinorVersion: string;
  isSub: string;
  productId: string;
  triggerContext: ReturnType<typeof getTriggerContext>;
};

export function getNativePurchaseUiShownBucket(elapsedMs: number): NativePurchaseUiShownBucket {
  const bucket = NATIVE_PURCHASE_UI_SHOWN_BUCKETS.find(({ maxMs }) => elapsedMs <= maxMs);
  return bucket?.label ?? "timeout";
}

export function getNativePurchaseTapCountBucket(tapCount: number): NativePurchaseTapCountBucket {
  const bucket = NATIVE_PURCHASE_TAP_COUNT_BUCKETS.find(({ max }) => tapCount <= max);
  return bucket?.label ?? "4+";
}

function getNativePurchaseContext(
  deviceMeta: DeviceMeta,
  isSubscription: boolean,
  productId: string,
): NativePurchaseContext {
  const appMinorVersion = getRobloxAppMinorVersion();
  return {
    appMinorVersion: appMinorVersion == null ? "unknown" : String(appMinorVersion),
    isSub: String(isSubscription),
    productId,
    triggerContext: getTriggerContext(deviceMeta, isSubscription),
  };
}

function trackNativePurchaseUiShown(
  context: NativePurchaseContext,
  result: NativePurchaseUiShownResult,
): void {
  const bucket =
    result.outcome === "shown" ? getNativePurchaseUiShownBucket(result.elapsedMs) : result.outcome;
  const tapCount = getNativePurchaseTapCountBucket(result.tapCount);

  trackCounter("NativePurchaseUiShownTime", {
    bucket,
    tapCount,
    appMinorVersion: context.appMinorVersion,
    isSub: context.isSub,
  });
  paymentFlowAnalyticsService.sendUserPurchaseFlowEventViaFetch({
    triggerContext: context.triggerContext,
    isMidPurchaseStep: true,
    viewName: paymentFlowAnalyticsService.ENUM_VIEW_NAME.NATIVE_PURCHASE_UI_SHOWN_TIME,
    purchaseEventType: paymentFlowAnalyticsService.ENUM_PURCHASE_EVENT_TYPE.VIEW_SHOWN,
    // Event-only, so later purchase-flow events don't carry this watch's fields.
    eventOnlyMetadata: {
      appMinorVersion: context.appMinorVersion,
      isSub: context.isSub,
      productId: context.productId,
      outcome: result.outcome,
      tapCount: String(result.tapCount),
      ...(result.outcome === "shown" ? { elapsedMs: String(result.elapsedMs) } : {}),
      ...(result.hiddenElapsedMs === undefined
        ? {}
        : { hiddenElapsedMs: String(result.hiddenElapsedMs) }),
    },
  });
}

function trackNativePurchaseHidden(result: NativePurchaseHiddenResult): void {
  trackCounter("NativePurchaseUiHiddenTime", {
    bucket:
      result.outcome === "hidden" ? getNativePurchaseUiShownBucket(result.elapsedMs) : "notHidden",
    afterBlur: String(result.outcome === "hidden" && result.afterBlur),
  });
}

/**
 * Starts a watch after an in-app purchase click and logs how long the native
 * sheet takes to appear (blur) and how long until the page is hidden, each up
 * to 30 seconds.
 */
export function startNativePurchaseHandoffWatch(
  deviceMeta: DeviceMeta,
  isSubscription: boolean,
  productId: string,
): void {
  if (!deviceMeta.isIosApp && !deviceMeta.isAndroidApp) {
    return;
  }

  const context = getNativePurchaseContext(deviceMeta, isSubscription, productId);

  watchNativePurchaseHandoff({
    onUiShown: result => {
      trackNativePurchaseUiShown(context, result);
    },
    onHidden: trackNativePurchaseHidden,
  });
}
