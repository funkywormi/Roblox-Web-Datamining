import { ThumbnailTypes } from '@rbx/thumbnails';
import TransactionItemType from '../enums/TransactionItemType';
import TransactionItem from '../interfaces/TransactionItem';

export type ThumbnailTarget = {
  type: ThumbnailTypes;
  targetId: number;
};

const buildThumbnailTarget = (
  type: ThumbnailTypes,
  targetId: number | null | undefined
): ThumbnailTarget | null =>
  targetId !== null && targetId !== undefined ? { type, targetId } : null;

export const getThumbnailTargetForItem = (
  item: TransactionItem | null | undefined
): ThumbnailTarget | null => {
  if (!item) return null;
  // If a transaction item has an image asset, use the corresponding asset thumbnail
  if (item.imageAssetId !== null && item.imageAssetId !== undefined) {
    return buildThumbnailTarget(ThumbnailTypes.assetThumbnail, item.imageAssetId);
  }
  switch (item.type) {
    case TransactionItemType.Asset:
    case TransactionItemType.SubscriptionProduct:
      return buildThumbnailTarget(ThumbnailTypes.assetThumbnail, item.id);
    case TransactionItemType.GamePass:
      return buildThumbnailTarget(ThumbnailTypes.gamePassIcon, item.id);
    case TransactionItemType.Bundle:
      return buildThumbnailTarget(ThumbnailTypes.bundleThumbnail, item.id);
    case TransactionItemType.DeveloperProduct:
      return buildThumbnailTarget(ThumbnailTypes.developerProductIcon, item.id);
    case TransactionItemType.AffiliatePayout:
    case TransactionItemType.PrivateServer:
    case TransactionItemType.Place:
    case TransactionItemType.RobloxSelectTransfer:
    case TransactionItemType.CreatorRewardsPayout:
      return buildThumbnailTarget(ThumbnailTypes.gameIcon, item.place?.universeId);
    case TransactionItemType.RobloxProduct:
      // Show official Roblox group icon
      return buildThumbnailTarget(ThumbnailTypes.groupIcon, 7);
    default:
      console.error(`Unable to identify transaction thumbnail for item with id ${item.id}`);
      return null;
  }
};
