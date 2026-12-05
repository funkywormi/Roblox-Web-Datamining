import { document, window } from "@rbx/core-lib/browser";

/** Longest the purchase spinner waits for the page to hand the purchase off, by default. */
export const PURCHASE_HANDOFF_TIMEOUT_MS = 30000;

const CAPTURE = { capture: true } as const;

/**
 * What ended the wait: the window lost focus, the page was hidden, it came back from the
 * back-forward cache, the timeout passed, or there is no window to watch.
 */
export type PurchaseHandoffSignal = "blur" | "hidden" | "pageshow" | "timeout" | "noWindow";

/**
 * Calls `onDone` once the purchase has left the page, with the signal that showed it: the window
 * loses focus to a native purchase sheet or the device browser, the page is hidden, or it comes
 * back from the back-forward cache. If none of that happens within `timeoutMs` (30 seconds by
 * default, shorter for the spinner's iOS and Android native store caps), it gives up and calls
 * `onDone` anyway. A page that navigates away is unloaded before any of this matters. Returns a
 * function that stops waiting without calling `onDone`.
 */
export function waitForPurchaseHandoff(
  onDone: (signal: PurchaseHandoffSignal) => void,
  timeoutMs: number = PURCHASE_HANDOFF_TIMEOUT_MS,
): () => void {
  const browserWindow = window;
  const browserDocument = document;
  if (browserWindow === undefined || browserDocument === undefined) {
    onDone("noWindow");
    return () => undefined;
  }

  let isWaiting = true;
  const cleanups: (() => void)[] = [];

  const stop = () => {
    if (!isWaiting) {
      return;
    }
    isWaiting = false;
    cleanups.forEach(cleanup => {
      cleanup();
    });
  };

  const finish = (signal: PurchaseHandoffSignal) => {
    if (!isWaiting) {
      return;
    }
    stop();
    onDone(signal);
  };

  const onBlur = (event: FocusEvent) => {
    if (event.target === browserWindow) {
      finish("blur");
    }
  };
  const onVisibilityChange = () => {
    if (browserDocument.visibilityState === "hidden") {
      finish("hidden");
    }
  };
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted) {
      finish("pageshow");
    }
  };

  browserWindow.addEventListener("blur", onBlur);
  browserWindow.addEventListener("pageshow", onPageShow);
  // Captured, so the reports run before web-telemetry's own hidden flush (registered earlier) and
  // their counters go out in that flush.
  browserDocument.addEventListener("visibilitychange", onVisibilityChange, CAPTURE);
  const timer = browserWindow.setTimeout(() => {
    finish("timeout");
  }, timeoutMs);
  cleanups.push(() => {
    browserWindow.removeEventListener("blur", onBlur);
    browserWindow.removeEventListener("pageshow", onPageShow);
    browserDocument.removeEventListener("visibilitychange", onVisibilityChange, CAPTURE);
    browserWindow.clearTimeout(timer);
  });

  return stop;
}
