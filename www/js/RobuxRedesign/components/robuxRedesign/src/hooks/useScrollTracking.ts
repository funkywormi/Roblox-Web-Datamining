import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { observeIntersection } from "@rbx/core-lib/element-visibility";
import { document, window } from "@rbx/core-lib/browser";
import { ROOT_ELEMENT_ID } from "../constants";
import {
  IMPRESSION_DEBOUNCE_MS,
  IMPRESSION_INTERSECTION_THRESHOLD,
  IMPRESSION_TRACKING_SELECTOR,
  PRODUCT_ID_ATTR,
  SECTION_TYPE_ATTR,
  SUBSCRIPTION_PRODUCT_ID_ATTR,
  SUBSCRIPTION_PRODUCT_TYPE_ATTR,
} from "../constants/impressionTracking";
import { markInlinePurchaseEventsReady } from "../modules/inlinePurchaseEvents/markInlinePurchaseEventsReady";
import { SectionBase } from "../types/buyRobuxPageData";
import { isNextJs } from "../utils/isNextJs";

export type SeenSubscriptionProduct = {
  subscriptionProductId: string;
  subscriptionProductType: string;
};

export type ImpressionData = {
  seenProducts: string[];
  seenSections: string[];
  seenSubscriptionProducts: SeenSubscriptionProduct[];
};

/**
 * Tag any element as a section impression target. Spread the result onto the
 * element you want tracked — typically the wrapping `<Section>`, but also
 * standalone elements rendered outside the section list (e.g., a button in
 * the Header for a section that lives there instead).
 */
export function getSectionTrackingProps(sectionBase: SectionBase) {
  return { [SECTION_TYPE_ATTR]: sectionBase.sectionType } as const;
}

/**
 * Tag any element as a product impression target. Spread the result onto the
 * element representing a single purchasable product.
 */
export function getRobuxProductTrackingProps(productId: string) {
  return { [PRODUCT_ID_ATTR]: productId } as const;
}

/**
 * Tag any element as a subscription product impression target. Subscription
 * impressions are tracked separately from Robux products because the
 * product-type discriminator (e.g., PRODUCT_TYPE_ROBLOX_PLUS) needs to flow
 * through to analytics alongside the id.
 */
export function getSubscriptionProductTrackingProps(
  subscriptionProductId: string,
  subscriptionProductType: string,
) {
  return {
    [SUBSCRIPTION_PRODUCT_ID_ATTR]: subscriptionProductId,
    [SUBSCRIPTION_PRODUCT_TYPE_ATTR]: subscriptionProductType,
  } as const;
}

/**
 * Simple debounce utility following the pattern from discovery-common.
 * The third function reports whether a callback is waiting, so a page leave can send it now.
 */
function debounce<T extends unknown[]>(
  func: (...args: T) => void,
  timeout: number,
): [(...args: T) => void, () => void, () => boolean] {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return [
    (...args: T) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        func(...args);
      }, timeout);
    },
    () => {
      clearTimeout(timer);
      timer = undefined;
    },
    () => timer !== undefined,
  ];
}

export function useScrollTracking(onLeave?: (seen: ImpressionData) => void): ImpressionData {
  // Track seen items by their string identifier (section type / product id) so
  // we don't conflate position-in-DOM with position-in-data-array. Sets are
  // refs because we want stability across renders without re-running effects.
  const seenSectionTypesRef = useRef<Set<string>>(new Set());
  const seenProductIdsRef = useRef<Set<string>>(new Set());
  // Map keyed by subscription product id so the same product can't be counted
  // twice while still preserving its product type for downstream analytics.
  const seenSubscriptionProductsRef = useRef<Map<string, string>>(new Map());

  const [impressionData, setImpressionData] = useState<ImpressionData>({
    seenProducts: [],
    seenSections: [],
    seenSubscriptionProducts: [],
  });
  // The leave listener reads the latest reporter without re-subscribing the observer.
  const onLeaveRef = useRef(onLeave);
  useEffect(() => {
    onLeaveRef.current = onLeave;
  }, [onLeave]);

  const readImpressions = useCallback(
    (): ImpressionData => ({
      seenProducts: [...seenProductIdsRef.current],
      seenSections: [...seenSectionTypesRef.current],
      seenSubscriptionProducts: Array.from(
        seenSubscriptionProductsRef.current,
        ([subscriptionProductId, subscriptionProductType]) => ({
          subscriptionProductId,
          subscriptionProductType,
        }),
      ),
    }),
    [],
  );

  const updateImpressions = useCallback(() => {
    setImpressionData(readImpressions());
  }, [readImpressions]);

  const [debouncedUpdateImpressions, cancelUpdateImpressions, isImpressionPending] = useMemo(
    () => debounce(updateImpressions, IMPRESSION_DEBOUNCE_MS),
    [updateImpressions],
  );

  // Dispatch table keyed by the identity attribute. Each handler reads any
  // additional attributes it needs from the same element and returns whether
  // a new impression was recorded. Adding a new tracked entity type is a
  // single new entry here plus a new field in `updateImpressions` — the
  // observer loop itself doesn't change.
  const trackingHandlers = useMemo(
    (): { attr: string; record: (target: Element) => boolean }[] => [
      {
        attr: SECTION_TYPE_ATTR,
        record: target => {
          const sectionType = target.getAttribute(SECTION_TYPE_ATTR);
          if (!sectionType || seenSectionTypesRef.current.has(sectionType)) {
            return false;
          }
          seenSectionTypesRef.current.add(sectionType);
          return true;
        },
      },
      {
        attr: PRODUCT_ID_ATTR,
        record: target => {
          const productId = target.getAttribute(PRODUCT_ID_ATTR);
          if (!productId || seenProductIdsRef.current.has(productId)) {
            return false;
          }
          seenProductIdsRef.current.add(productId);
          return true;
        },
      },
      {
        attr: SUBSCRIPTION_PRODUCT_ID_ATTR,
        record: target => {
          const subscriptionProductId = target.getAttribute(SUBSCRIPTION_PRODUCT_ID_ATTR);
          if (
            !subscriptionProductId ||
            seenSubscriptionProductsRef.current.has(subscriptionProductId)
          ) {
            return false;
          }
          // Empty string fallback keeps the type field present even if the
          // tagging element omitted it for some reason.
          const subscriptionProductType = target.getAttribute(SUBSCRIPTION_PRODUCT_TYPE_ATTR) ?? "";
          seenSubscriptionProductsRef.current.set(subscriptionProductId, subscriptionProductType);
          return true;
        },
      },
    ],
    [],
  );

  const onElementObserve = useCallback(
    (entries: IntersectionObserverEntry[], observer: IntersectionObserver) => {
      let hasNewImpressions = false;

      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }

        const { target } = entry;
        for (const { attr, record } of trackingHandlers) {
          if (!target.hasAttribute(attr)) {
            continue;
          }
          if (record(target)) {
            hasNewImpressions = true;
          }
          observer.unobserve(target);
          break;
        }
      }

      if (hasNewImpressions) {
        debouncedUpdateImpressions();
      }
    },
    [debouncedUpdateImpressions, trackingHandlers],
  );

  useEffect(() => {
    // Next.js already recorded whatever was on screen. Stop that script, flushing what it held,
    // before this observer reports the same elements.
    if (isNextJs()) {
      markInlinePurchaseEventsReady();
    }

    // Scope to the page's React root so we cover both the body sections and
    // anything the Header renders (e.g., a tagged RobuxGift button), while
    // avoiding any unrelated `data-...` usage elsewhere in the app.
    const root = document?.getElementById(ROOT_ELEMENT_ID);
    if (!root) {
      return;
    }

    const elements = [...root.querySelectorAll(IMPRESSION_TRACKING_SELECTOR)];
    if (elements.length === 0) {
      return;
    }

    const disconnect = observeIntersection(
      {
        elements,
        threshold: IMPRESSION_INTERSECTION_THRESHOLD,
      },
      onElementObserve,
    );

    // The debounced state update is what normally reaches the sender, and that effect does not run
    // once the page is going away. Send the waiting lists from the handler and cancel the timer so
    // it does not send them again if the page stays open.
    const currentWindow = window;
    const currentDocument = document;
    const flushPendingImpression = () => {
      if (!currentWindow || !currentDocument || !isImpressionPending()) {
        return;
      }
      cancelUpdateImpressions();
      const seen = readImpressions();
      const report = onLeaveRef.current;
      if (report) {
        report(seen);
        return;
      }
      setImpressionData(seen);
    };
    const onVisibilityChange = () => {
      if (currentDocument?.visibilityState === "hidden") {
        flushPendingImpression();
      }
    };
    currentDocument?.addEventListener("visibilitychange", onVisibilityChange);
    currentWindow?.addEventListener("pagehide", flushPendingImpression);

    return () => {
      disconnect();
      cancelUpdateImpressions();
      currentDocument?.removeEventListener("visibilitychange", onVisibilityChange);
      currentWindow?.removeEventListener("pagehide", flushPendingImpression);
    };
  }, [onElementObserve, cancelUpdateImpressions, isImpressionPending, readImpressions]);

  return impressionData;
}
