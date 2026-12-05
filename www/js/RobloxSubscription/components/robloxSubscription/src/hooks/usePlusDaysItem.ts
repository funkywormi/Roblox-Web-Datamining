import { ClaimItemStatus, EventStatus } from "@rbx/client-subscriptions-api/v2";
import { ItemType } from "@rbx/core-scripts/deep-link";
import { userId } from "@rbx/core-scripts/meta/user";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { getOwnsGiftItemQueryKey, useOwnsGiftItem } from "./useOwnsGiftItem";
import { usePlusDaysEligibility } from "./usePlusDaysEligibility";
import { getAssetName } from "../clients/catalog";
import { subscriptionEventsApi } from "../clients/subscriptions";
import { Event } from "../utils/eventsCounter";
import { PLUS_DAYS_EVENT_TYPE, PLUS_DAYS_PRODUCT_TYPE } from "../utils/plusDaysEasterEgg";
import { publishMetric } from "../utils/publishMetric";

import type { GiftItem } from "../utils/giftItemNavigation";

export type PlusDaysItem = {
  /** Today's item, while the user can claim it or has claimed it. */
  assetId: number | undefined;
  /** The item's catalog name, when the catalog returned one. */
  name: string | undefined;
  isClaimed: boolean;
  isClaiming: boolean;
  claim: () => void;
};

/** Today's Plus Days item, which a user with a paid Plus subscription can claim once. */
export const usePlusDaysItem = (): PlusDaysItem => {
  const queryClient = useQueryClient();
  const { productId, eligibility } = usePlusDaysEligibility({
    enabled: true,
    failureEvent: Event.PLUS_DAYS_ITEM_ELIGIBILITY_FAILED,
    refetchOnMount: true,
  });

  const currentItemQuery = useQuery({
    queryKey: ["plus-days-current-item"],
    queryFn: async () => {
      const { items } = await subscriptionEventsApi.subscriptionEventsListEventItems({
        eventType: PLUS_DAYS_EVENT_TYPE,
      });
      return items[0] ?? null;
    },
    enabled: eligibility?.status === EventStatus.Subscribed,
    staleTime: Infinity,
    // Refetches when the item ends, so a page left open moves on to the next one. Once it has ended, waiting a
    // minute keeps a client clock that runs ahead of the server's from refetching in a loop.
    refetchInterval: currentItem => {
      if (currentItem == null) {
        return false;
      }
      const msUntilEnd = currentItem.endTimestampMs - Date.now();
      return msUntilEnd > 0 ? msUntilEnd : 60_000;
    },
    // A hidden page skips interval refetches otherwise, and this page's client doesn't refetch on focus.
    refetchIntervalInBackground: true,
  });

  useEffect(() => {
    if (currentItemQuery.isError) {
      publishMetric(Event.PLUS_DAYS_ITEM_LIST_FAILED);
    }
  }, [currentItemQuery.isError]);

  const currentAssetId = currentItemQuery.data?.assetId;
  const item: GiftItem = { itemId: currentAssetId ?? 0, itemType: ItemType.Asset };
  const { data: isOwned } = useOwnsGiftItem(currentAssetId !== undefined, item);
  const nameQuery = useQuery({
    queryKey: ["plus-days-item-name", currentAssetId],
    queryFn: () => getAssetName(currentAssetId ?? 0),
    enabled: currentAssetId !== undefined,
    retry: 1,
    retryDelay: 100,
    staleTime: Infinity,
  });

  const claimMutation = useMutation({
    mutationFn: (assetId: number) =>
      subscriptionEventsApi.subscriptionEventsClaimItem({
        claimItemRequest: {
          eventType: PLUS_DAYS_EVENT_TYPE,
          subscriptionProductKey: { type: PLUS_DAYS_PRODUCT_TYPE, id: productId ?? "" },
          assetId,
        },
      }),
    onSuccess: (response, assetId) => {
      if (response.status === ClaimItemStatus.Claimed) {
        queryClient.setQueryData(
          getOwnsGiftItemQueryKey(userId(), { itemId: assetId, itemType: ItemType.Asset }),
          true,
        );
      } else {
        publishMetric(Event.PLUS_DAYS_ITEM_CLAIM_REJECTED);
      }
    },
    onError: () => {
      publishMetric(Event.PLUS_DAYS_ITEM_CLAIM_FAILED);
    },
  });

  // A rejected claim means the item or the user's subscription no longer qualifies. It only hides the item it was
  // for, so the next item still shows.
  const isRejected =
    claimMutation.variables === currentAssetId &&
    claimMutation.data !== undefined &&
    claimMutation.data.status !== ClaimItemStatus.Claimed;
  const isClaimable = isOwned === false && !isRejected;
  const isClaimed = isOwned === true;
  // Waiting for the name keeps the title from changing after the banner shows. A failed lookup shows it without one.
  const isNameSettled = nameQuery.isSuccess || nameQuery.isError;
  return {
    assetId: (isClaimable || isClaimed) && isNameSettled ? currentAssetId : undefined,
    name: nameQuery.data ?? undefined,
    isClaimed,
    isClaiming: claimMutation.isPending,
    claim: () => {
      if (currentAssetId !== undefined) {
        claimMutation.mutate(currentAssetId);
      }
    },
  };
};
