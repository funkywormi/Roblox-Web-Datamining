import { EventStatus, EventStatusReason } from "@rbx/client-subscriptions-api/v2";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import { subscriptionEventsApi } from "../clients/subscriptions";
import { Event } from "../utils/eventsCounter";
import {
  getPlusDaysProductId,
  navigateToPlusDaysTab,
  PLUS_DAYS_EVENT_TYPE,
  PLUS_DAYS_PRODUCT_TYPE,
  readPlusDaysSupport,
} from "../utils/plusDaysEasterEgg";
import { publishMetric } from "../utils/publishMetric";

import type { GetEventEligibilityResponse } from "@rbx/client-subscriptions-api/v2";
import type { DeviceMeta } from "@rbx/core-scripts/meta/device";

export type PlusDaysEasterEgg = {
  isClaimable: boolean;
  /** Set once a claim unlocks the event in an app that can't open the Plus Days tab until it's restarted. */
  shouldPromptRestart: boolean;
  isClaiming: boolean;
  claim: () => void;
};

/**
 * The Plus Days easter egg, for users the event holds back until they find it. A claim unlocks the event, then opens
 * its tab in apps whose campaign deep link can refresh eligibility. Other apps still show the eligibility they fetched
 * at launch, so the user is asked to restart instead.
 */
export const usePlusDaysEasterEgg = (deviceMeta: DeviceMeta): PlusDaysEasterEgg => {
  const queryClient = useQueryClient();
  const productId = useMemo(() => getPlusDaysProductId(window.location.hostname), []);
  const canOpenTab = useMemo(() => readPlusDaysSupport(window.location.search), []);
  const queryKey = ["plus-days-event-eligibility", productId];

  const eligibilityQuery = useQuery({
    queryKey,
    queryFn: () =>
      subscriptionEventsApi.subscriptionEventsGetEventEligibility({
        eventType: PLUS_DAYS_EVENT_TYPE,
        subscriptionProductType: PLUS_DAYS_PRODUCT_TYPE,
        subscriptionProductId: productId ?? "",
      }),
    enabled: deviceMeta.isInApp && productId !== undefined,
    retry: 2,
    retryDelay: 100,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (eligibilityQuery.isError) {
      publishMetric(Event.PLUS_DAYS_ELIGIBILITY_FAILED);
    }
  }, [eligibilityQuery.isError]);

  const claimMutation = useMutation({
    mutationFn: () =>
      subscriptionEventsApi.subscriptionEventsClaimEventEasterEgg({
        claimEventEasterEggRequest: {
          eventType: PLUS_DAYS_EVENT_TYPE,
          subscriptionProductKey: { type: PLUS_DAYS_PRODUCT_TYPE, id: productId ?? "" },
        },
      }),
    onSuccess: async response => {
      queryClient.setQueryData<GetEventEligibilityResponse>(queryKey, response);
      if (response.status === EventStatus.Eligible && canOpenTab) {
        await navigateToPlusDaysTab();
      }
    },
    onError: () => {
      publishMetric(Event.PLUS_DAYS_EASTER_EGG_CLAIM_FAILED);
    },
  });

  const eligibility = eligibilityQuery.data;
  const isHeldBack =
    eligibility?.status === EventStatus.Ineligible &&
    eligibility.reason === EventStatusReason.EasterEggNotClaimed;
  return {
    isClaimable: isHeldBack,
    shouldPromptRestart: claimMutation.data?.status === EventStatus.Eligible && !canOpenTab,
    isClaiming: claimMutation.isPending,
    claim: () => {
      claimMutation.mutate();
    },
  };
};
