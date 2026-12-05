import { document, window } from "@rbx/core-lib/browser";

/**
 * `shown` is the time until the native sheet took over. `timeout` means it
 * never did within 30 seconds. `tapCount` is how many purchase taps happened
 * during the watch, including the tap that started it. `hiddenElapsedMs` is
 * the time until the page became hidden, when that happened before the watch
 * reported.
 */
export type NativePurchaseUiShownResult =
  | { outcome: "shown"; elapsedMs: number; tapCount: number; hiddenElapsedMs?: number }
  | { outcome: "timeout"; tapCount: number; hiddenElapsedMs?: number };

/**
 * `hidden` is the time until the page first became hidden, which Android does
 * when the Play sheet opens. `afterBlur` says whether this handoff's watch had
 * already seen a blur. `notHidden` means the page didn't become hidden within
 * 30 seconds.
 */
export type NativePurchaseHiddenResult =
  | { outcome: "hidden"; elapsedMs: number; afterBlur: boolean }
  | { outcome: "notHidden" };

export const NATIVE_PURCHASE_UI_SHOWN_TIMEOUT_MS = 30000;

type ActiveWatch = {
  tapCount: number;
  recordTap: () => void;
};

let activeWatch: ActiveWatch | null = null;

type WatchNativePurchaseHandoffOptions = {
  onUiShown?: (result: NativePurchaseUiShownResult) => void;
  onHidden?: (result: NativePurchaseHiddenResult) => void;
  uiShownTimeoutMs?: number;
};

// Captured, so the hidden report runs before web-telemetry's own hidden flush (registered earlier)
// and its counter goes out in that flush.
const CAPTURE = { capture: true } as const;

/**
 * Measures how long a native purchase sheet takes to take over after a click.
 * A window blur means the sheet opened. If 30 seconds pass first, the watch
 * reports a timeout. Another click while the watch is running is counted as
 * another tap and does not restart the timer, because the blur still belongs
 * to the first click.
 *
 * Each watch also starts its own hidden tracking, which reports `onHidden` at
 * the first time the page becomes hidden, or `notHidden` after 30 seconds. It
 * stops without reporting on `pagehide`. `beforeunload` is deliberately not
 * used: the handoff is itself a navigation that the app cancels, and the
 * WebView fires `beforeunload` when it starts.
 */
export function watchNativePurchaseHandoff({
  onUiShown,
  onHidden,
  uiShownTimeoutMs = NATIVE_PURCHASE_UI_SHOWN_TIMEOUT_MS,
}: WatchNativePurchaseHandoffOptions): void {
  const browserWindow = window;
  const browserDocument = document;
  if (browserWindow === undefined || browserDocument === undefined) {
    return;
  }

  if (activeWatch) {
    activeWatch.recordTap();
    return;
  }

  const startedAt = Date.now();
  const watch: ActiveWatch & {
    blurSeen: boolean;
    hiddenElapsedMs?: number;
    shownTimer?: number;
    onBlur?: (event: FocusEvent) => void;
  } = {
    tapCount: 1,
    blurSeen: false,
    recordTap: () => undefined,
  };

  const stop = () => {
    if (activeWatch !== watch) {
      return;
    }
    activeWatch = null;
    if (watch.shownTimer !== undefined) {
      browserWindow.clearTimeout(watch.shownTimer);
    }
    if (watch.onBlur !== undefined) {
      browserWindow.removeEventListener("blur", watch.onBlur);
    }
  };
  const hidden = () =>
    watch.hiddenElapsedMs === undefined ? {} : { hiddenElapsedMs: watch.hiddenElapsedMs };
  watch.recordTap = () => {
    watch.tapCount += 1;
  };
  activeWatch = watch;

  watch.onBlur = (event: FocusEvent) => {
    if (event.target !== browserWindow || activeWatch !== watch) {
      return;
    }
    watch.blurSeen = true;
    const elapsedMs = Date.now() - startedAt;
    const { tapCount } = watch;
    stop();
    onUiShown?.({ outcome: "shown", elapsedMs, tapCount, ...hidden() });
  };

  watch.shownTimer = browserWindow.setTimeout(() => {
    if (activeWatch !== watch) {
      return;
    }
    const { tapCount } = watch;
    stop();
    onUiShown?.({ outcome: "timeout", tapCount, ...hidden() });
  }, uiShownTimeoutMs);

  browserWindow.addEventListener("blur", watch.onBlur);

  const tracking: {
    timer?: number;
    onVisibilityChange?: () => void;
    onPageHide?: () => void;
  } = {};
  const stopTracking = () => {
    browserWindow.clearTimeout(tracking.timer);
    if (tracking.onVisibilityChange !== undefined) {
      browserDocument.removeEventListener("visibilitychange", tracking.onVisibilityChange, CAPTURE);
    }
    if (tracking.onPageHide !== undefined) {
      browserWindow.removeEventListener("pagehide", tracking.onPageHide, CAPTURE);
    }
  };

  tracking.onVisibilityChange = () => {
    if (browserDocument.visibilityState !== "hidden") {
      return;
    }
    const elapsedMs = Date.now() - startedAt;
    watch.hiddenElapsedMs = elapsedMs;
    stopTracking();
    onHidden?.({ outcome: "hidden", elapsedMs, afterBlur: watch.blurSeen });
  };
  tracking.onPageHide = stopTracking;
  tracking.timer = browserWindow.setTimeout(() => {
    stopTracking();
    onHidden?.({ outcome: "notHidden" });
  }, uiShownTimeoutMs);

  browserDocument.addEventListener("visibilitychange", tracking.onVisibilityChange, CAPTURE);
  browserWindow.addEventListener("pagehide", tracking.onPageHide, CAPTURE);
}
