import { useCallback, useContext, useEffect, useMemo, useRef } from "react";
import {
  paymentFlowAnalyticsService as pfas,
  PurchaseEventType,
  ViewMessage,
  ViewName,
  type PurchaseStatus,
} from "@rbx/payments/payments-flow-analytics";
import { BuyRobuxPageContext } from "../contexts/BuyRobuxPageContext";
import { isNextJsPageViewEventFired } from "../modules/inlinePurchaseEvents/isNextJsPageViewEventFired";
import { getTrackingContextMetadata } from "../utils/getTrackingContextMetadata";
import { getTriggerContext } from "../utils/getTriggerContext";
import { useApplePayAvailabilityTracking } from "./useApplePayAvailabilityTracking";
import { type ImpressionData, useScrollTracking } from "./useScrollTracking";

export type Tracking = {
  trackFlow: (
    viewName: ViewName,
    eventType: PurchaseEventType,
    viewMessage?: ViewMessage,
    // Values must be strings: the warehouse drops all metadata on an event if any value is not.
    eventMetadata?: Record<string, string>,
  ) => void;
  trackStatus: (viewName: ViewName, status: PurchaseStatus, viewMessage?: string) => void;
};

export function useTracking(): Tracking {
  const {
    limitedTimeBonusItem,
    bonusItemId,
    paymentSession,
    productIds,
    purchaseFlowId,
    robuxBalance,
    sectionNames,
    subscriptionProductIds,
    urlParams,
    deviceMeta,
  } = useContext(BuyRobuxPageContext);

  const applePayAvailability = useApplePayAvailabilityTracking();

  const {
    ENUM_VIEW_NAME: { PREMIUM_PURCHASE, PRODUCT_PURCHASE, PRODUCT_PURCHASE_IMPRESSION },
    ENUM_PURCHASE_EVENT_TYPE: { VIEW_SHOWN, USER_INPUT },
  } = pfas;

  const contextMetadata = useMemo(
    () =>
      getTrackingContextMetadata({
        applePayAvailability,
        ctx: urlParams.ctx,
        limitedTimeBonusItemIds: limitedTimeBonusItem.ids,
        paymentSessionId: paymentSession?.id,
        personalizedBonusItem: bonusItemId,
        robuxBalance,
        robuxPackageIds: productIds,
        sectionNames,
        subscriptionProductIds,
      }),
    [
      applePayAvailability,
      urlParams,
      limitedTimeBonusItem,
      paymentSession,
      bonusItemId,
      robuxBalance,
      productIds,
      sectionNames,
      subscriptionProductIds,
    ],
  );

  const trackFlow = useCallback(
    (
      viewName: ViewName,
      purchaseEventType: PurchaseEventType,
      viewMessage?: ViewMessage,
      eventMetadata?: Record<string, string>,
    ) => {
      pfas.sendUserPurchaseFlowEventViaFetch({
        triggerContext: getTriggerContext(deviceMeta, viewName === PREMIUM_PURCHASE),
        isMidPurchaseStep: true,
        viewName,
        purchaseEventType,
        viewMessage,
        eventMetadata: {
          ...contextMetadata,
          ...eventMetadata,
        },
      });
    },
    [contextMetadata, PREMIUM_PURCHASE, deviceMeta],
  );

  const reportSeen = useCallback(
    ({ seenProducts, seenSections, seenSubscriptionProducts }: ImpressionData) => {
      if (
        seenProducts.length === 0 &&
        seenSections.length === 0 &&
        seenSubscriptionProducts.length === 0
      ) {
        return;
      }
      trackFlow(PRODUCT_PURCHASE_IMPRESSION, USER_INPUT, undefined, {
        seenProducts: seenProducts.toString(),
        seenSections: seenSections.toString(),
        // Subscription products carry both an id and a product type, so a
        // single JSON-stringified array preserves the pairing without forcing
        // downstream consumers to align two parallel CSV fields by index.
        seenSubscriptionProducts: JSON.stringify(seenSubscriptionProducts),
      });
    },
    [trackFlow, PRODUCT_PURCHASE_IMPRESSION, USER_INPUT],
  );

  // A leave flushes through reportSeen directly. The state below is the debounced path.
  const { seenProducts, seenSections, seenSubscriptionProducts } = useScrollTracking(reportSeen);

  const trackStatus = useCallback(
    (viewName: ViewName, status: PurchaseStatus, viewMessage?: string) => {
      pfas.sendUserPurchaseStatusEventViaFetch({
        triggerContext: getTriggerContext(deviceMeta, viewName === PREMIUM_PURCHASE),
        status,
        viewMessage,
        viewName,
      });
    },
    [PREMIUM_PURCHASE, deviceMeta],
  );

  // The page view, once per page load
  const isPageViewEventFiredRef = useRef(false);
  useEffect(() => {
    if (isPageViewEventFiredRef.current) {
      return;
    }
    isPageViewEventFiredRef.current = true;
    if (isNextJsPageViewEventFired(purchaseFlowId)) {
      // The inline page view bypasses the service, which is what used to store this metadata for
      // events that send with only their own fields, such as hydration timing.
      pfas.mergeEventMetadata(contextMetadata);
      return;
    }
    pfas.sendUserPurchaseFlowEventViaFetch({
      triggerContext: getTriggerContext(deviceMeta, false),
      isMidPurchaseStep: true,
      viewName: PRODUCT_PURCHASE,
      purchaseEventType: VIEW_SHOWN,
      eventMetadata: contextMetadata,
    });
  }, [contextMetadata, deviceMeta, purchaseFlowId, PRODUCT_PURCHASE, VIEW_SHOWN]);

  useEffect(() => {
    reportSeen({ seenProducts, seenSections, seenSubscriptionProducts });
  }, [seenProducts, seenSections, seenSubscriptionProducts, reportSeen]);

  return {
    trackFlow,
    trackStatus,
  };
}
