import type { AvatarInventoryItem } from "../services/avatarAPIService";

const assetItemType = 1;

// Avatar Spawn Effect (Plus) is only editable in the app for MVP: web can't render it, so it stays
// out of the editor lists (Recently Acquired and Recently Worn ask for every type). Worn spawn
// effects still round-trip through wear and outfit saves.
const hiddenAssetTypeIds = [97];

/**
 * Hides inventory items the web avatar editor doesn't offer: asset types it can't edit, and
 * Plus-exclusive items for users without a Roblox Plus subscription.
 * Items from older API responses that omit `isPlusExclusive` remain visible.
 */
export default function filterAvatarInventoryItems(
  items: AvatarInventoryItem[],
  isPlusSubscriber: boolean,
): AvatarInventoryItem[] {
  return items.filter(
    item =>
      !(
        item.itemCategory.itemType === assetItemType &&
        hiddenAssetTypeIds.includes(item.itemCategory.itemSubType)
      ) &&
      (isPlusSubscriber || item.isPlusExclusive !== true),
  );
}
