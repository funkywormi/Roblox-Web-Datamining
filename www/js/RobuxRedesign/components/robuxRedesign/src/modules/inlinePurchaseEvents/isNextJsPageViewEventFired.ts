import { window } from "@rbx/core-lib/browser";
import type { InlineViewShownRecord } from "./sendInlinePurchaseEvents";

/** Set on `window` by the inline script once it has sent the page view. */
export const INLINE_VIEW_SHOWN_SENT_KEY = "__rbxBuyRobuxViewShownSent" as const;

type ViewShownWindow = {
  [INLINE_VIEW_SHOWN_SENT_KEY]?: Partial<InlineViewShownRecord>;
};

/**
 * Whether the server-rendered inline script has already sent the page-level ViewShown for this
 * flow. Keyed by flow so a record left from an earlier visit in the same document does not
 * suppress this one. Always false on .NET pages and on the server.
 */
export const isNextJsPageViewEventFired = (purchaseFlowId: string | undefined): boolean => {
  if (!purchaseFlowId || window === undefined) {
    return false;
  }
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- written only by sendInlinePurchaseEvents.ts
  const sent = (window as ViewShownWindow)[INLINE_VIEW_SHOWN_SENT_KEY];
  return sent?.purchaseFlowUuid === purchaseFlowId;
};
