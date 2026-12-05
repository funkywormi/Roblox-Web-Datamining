import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import { subscriptionEventsApi } from "../clients/subscriptions";
import {
  getPlusDaysProductId,
  PLUS_DAYS_EVENT_TYPE,
  PLUS_DAYS_PRODUCT_TYPE,
} from "../utils/plusDaysEasterEgg";
import { publishMetric } from "../utils/publishMetric";

import type { Event } from "../utils/eventsCounter";

export const getPlusDaysEligibilityQueryKey = (productId: string | undefined) => [
  "plus-days-event-eligibility",
  productId,
];

export type PlusDaysEligibilityOptions = {
  enabled: boolean;
  /** Fired when the check fails, so each caller's failures are counted apart. */
  failureEvent: Event;
  /** Rechecks a cached status on mount, for views that can follow a purchase on the same page. */
  refetchOnMount?: boolean;
};

/** The user's Plus Days eligibility. The product ID is undefined in environments without the event. */
export const usePlusDaysEligibility = ({
  enabled,
  failureEvent,
  refetchOnMount = false,
}: PlusDaysEligibilityOptions) => {
  const productId = useMemo(() => getPlusDaysProductId(window.location.hostname), []);

  const eligibilityQuery = useQuery({
    queryKey: getPlusDaysEligibilityQueryKey(productId),
    queryFn: () =>
      subscriptionEventsApi.subscriptionEventsGetEventEligibility({
        eventType: PLUS_DAYS_EVENT_TYPE,
        subscriptionProductType: PLUS_DAYS_PRODUCT_TYPE,
        subscriptionProductId: productId ?? "",
      }),
    enabled: enabled && productId !== undefined,
    retry: 2,
    retryDelay: 100,
    staleTime: Infinity,
    refetchOnMount: refetchOnMount ? "always" : true,
  });

  useEffect(() => {
    if (eligibilityQuery.isError) {
      publishMetric(failureEvent);
    }
  }, [eligibilityQuery.isError, failureEvent]);

  return { productId, eligibility: eligibilityQuery.data };
};
