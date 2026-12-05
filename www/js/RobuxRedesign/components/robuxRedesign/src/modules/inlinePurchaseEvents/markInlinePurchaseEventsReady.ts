import { window } from "@rbx/core-lib/browser";

/** Set on `window` once React is observing impressions, so the inline script stops. */
export const INLINE_PURCHASE_EVENTS_READY_KEY = "__rbxBuyRobuxInlineEventsReady" as const;

/** Dispatched with the flag, so a script that is mid-debounce flushes and disconnects. */
export const INLINE_PURCHASE_EVENTS_READY_EVENT = "robuxinlineeventsready" as const;

type ReadyWindow = Window & {
  [INLINE_PURCHASE_EVENTS_READY_KEY]?: boolean;
};

/** React calls this as it starts its own impression observer. */
export const markInlinePurchaseEventsReady = (): void => {
  if (window === undefined) {
    return;
  }
  const page = window as ReadyWindow;
  page[INLINE_PURCHASE_EVENTS_READY_KEY] = true;
  window.dispatchEvent(new Event(INLINE_PURCHASE_EVENTS_READY_EVENT));
};
