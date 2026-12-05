import { userId } from "@rbx/core-scripts/meta/user";
import { useQuery } from "@tanstack/react-query";

import { getIsItemOwned } from "../clients/inventory";
import { GIFT_ITEM } from "../utils/giftItemNavigation";

import type { GiftItem } from "../utils/giftItemNavigation";

export const getOwnsGiftItemQueryKey = (ownerUserId: number | null, item: GiftItem) => [
  "owns-gift-item",
  ownerUserId,
  item.itemId,
  item.itemType,
];

export const useOwnsGiftItem = (enabled = true, item: GiftItem = GIFT_ITEM) => {
  const currentUserId = userId();

  return useQuery({
    queryKey: getOwnsGiftItemQueryKey(currentUserId, item),
    queryFn: () => {
      if (currentUserId == null) {
        throw new Error("Cannot check gift item ownership without a user id");
      }

      return getIsItemOwned(currentUserId, item);
    },
    enabled: enabled && currentUserId != null,
  });
};
