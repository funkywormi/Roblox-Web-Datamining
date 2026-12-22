import type React from "react";
import { Fragment, useRef } from "react";
import { ProductType, type ExperienceStoreItem } from "@rbx/client-experience-store-api/v1";
import { Button } from "@rbx/core-ui";
import {
  createItemPurchase,
  type ItemPurchaseProps,
} from "@rbx/purchase-common/create-item-purchase";
import { Thumbnail2d, ThumbnailAssetsSize, ThumbnailFormat, ThumbnailTypes } from "@rbx/thumbnails";
import { useTranslations } from "@rbx/www-common/i18n";
import developerProductConstants from "../../gameStore/constants/developerProductConstants";
import gameStoreV2Constants from "../constants";

const { gamePass: gamePassKeys } = gameStoreV2Constants.translationKeys;

export type TStoreSeller = {
  id: number;
  name: string;
};

type TItemPurchaseDetails = {
  purchaseProductId: number;
  detailsUrl: string;
  tileClassName: string;
  assetType: string;
  saleLocationId: number | undefined;
  requestLocationType: "WebExperienceDetailsPageStoreV2" | undefined;
};

// What differs between a game pass and a developer product, in one place.
const getItemPurchaseDetails = (
  item: ExperienceStoreItem,
  universeId: number,
): TItemPurchaseDetails | null => {
  switch (item.productType) {
    case ProductType.GamePass:
      // Passes buy with their product id, which is backfilled today but being deprecated.
      if (!item.productId) {
        return null;
      }
      return {
        purchaseProductId: Number(item.productId),
        detailsUrl: gameStoreV2Constants.url.gamePassDetailsPage(item.id),
        tileClassName: "real-game-pass",
        assetType: "Game Pass",
        saleLocationId: undefined,
        requestLocationType: undefined,
      };
    case ProductType.DeveloperProduct:
      return {
        // Developer products buy with their own id.
        purchaseProductId: Number(item.id),
        detailsUrl: developerProductConstants.url.developerProductDetailsPage(
          String(universeId),
          item.id,
        ).url,
        tileClassName: "developer-product-tile",
        assetType: "Product",
        saleLocationId: universeId,
        requestLocationType: "WebExperienceDetailsPageStoreV2",
      };
    default: {
      // Fails the build when a product type is added without a case here.
      const _unhandledProductType: never = item.productType;
      // GameStoreV2 already filters unknown types, so this is only a safety net.
      return null;
    }
  }
};

/** Discount details for the purchase modal, or null when the item isn't discounted. */
const toDiscountInformation = (
  item: ExperienceStoreItem,
): ItemPurchaseProps["discountInformation"] => {
  const discounts = item.priceDiscountDetails ?? [];
  if (discounts.length === 0) {
    return null;
  }

  return {
    originalPrice: item.basePriceInRobux,
    totalDiscountAmount: item.basePriceInRobux - item.priceInRobux,
    totalDiscountPercentage: discounts.reduce((total, discount) => total + discount.percent, 0),
    discounts: discounts.map(discount => ({
      discountAmount: discount.amountInRobux,
      discountPercentage: discount.percent,
      discountCampaign: discount.type,
    })),
  };
};

type TStoreItemCardProps = {
  item: ExperienceStoreItem;
  universeId: number;
  seller: TStoreSeller;
};

/**
 * One game pass or developer product. Keeps the legacy store's class names, which purchase-common,
 * the web purchase E2E tests (web-qaat-kits) and the legacy store CSS select on. "real-game-pass"
 * comes from the legacy grid, where it told actual passes apart from the creator's Add Pass tile.
 */
const StoreItemCard = ({
  item,
  universeId,
  seller,
}: TStoreItemCardProps): React.JSX.Element | null => {
  const translate = useTranslations("Feature.GamePass");
  // Created once per card, like RobuxPurchaseButton. Runtime-linked to the page's RobloxItemPurchase
  // external, so it isn't bundled here.
  const itemPurchaseRef = useRef<ReturnType<typeof createItemPurchase> | undefined>(undefined);
  itemPurchaseRef.current ??= createItemPurchase();
  const [ItemPurchase, itemPurchaseService] = itemPurchaseRef.current;

  const purchaseDetails = getItemPurchaseDetails(item, universeId);
  // A pass with no product id, or an unknown type GameStoreV2 didn't filter: skip it rather than guess.
  if (purchaseDetails === null) {
    return null;
  }

  const {
    purchaseProductId,
    detailsUrl,
    tileClassName,
    assetType,
    saleLocationId,
    requestLocationType,
  } = purchaseDetails;

  // Like control's developer product card: always the item's icon asset, 0 when it has none.
  const thumbnail = (
    <Thumbnail2d
      type={ThumbnailTypes.assetThumbnail}
      size={ThumbnailAssetsSize.size150}
      targetId={Number(item.iconImageAssetId ?? 0)}
      format={ThumbnailFormat.webp}
      altName={item.name}
      imgClassName="thumbnail"
      // Important variants, to beat the global .thumbnail-2d-container float and shimmer background.
      containerClass="gear-passes-asset !inline-block !radius-medium !bg-none"
    />
  );

  return (
    <li className={`list-item ${tileClassName}`}>
      <div className="store-card">
        {/* Square slot that holds its size while the thumbnail loads, like the legacy card. */}
        <div className="store-product-card-thumbnail">
          {/* Fills the slot, so a missing icon's broken-image placeholder (sized to its parent) shows. */}
          <a href={detailsUrl} aria-label={item.name} className="!block !width-full !height-full">
            {thumbnail}
          </a>
        </div>
        <div className="store-card-caption">
          <div className="text-overflow store-card-name" title={item.name}>
            {item.name}
          </div>
          <div className="store-card-price">
            <span className="icon-robux-16x16" />
            <span className="text-robux">{item.priceInRobux}</span>
          </div>
          <div className="store-card-footer">
            {/* Owned items can't be bought, so they don't mount the purchase modal or fetch a balance. */}
            {item.isOwned ? (
              <h5>{translate(gamePassKeys.LabelOwned, undefined, "Owned")}</h5>
            ) : (
              <Fragment>
                <Button
                  data-product-id={purchaseProductId}
                  onClick={() => itemPurchaseService.start()}
                  className="PurchaseButton btn-buy-md btn-full-width rbx-gear-passes-purchase"
                >
                  <span>{translate(gamePassKeys.LabelBuy, undefined, "Buy")}</span>
                </Button>
                <ItemPurchase
                  thumbnail={thumbnail}
                  productId={purchaseProductId}
                  assetName={item.name}
                  assetType={assetType}
                  sellerName={seller.name}
                  expectedCurrency={1}
                  expectedSellerId={seller.id}
                  expectedPrice={item.priceInRobux}
                  saleLocationId={saleLocationId}
                  requestLocationType={requestLocationType}
                  surface={{ scopeType: "web", page: { pageType: "experienceDetail", universeId } }}
                  // A confirmed purchase reloads the page, which refreshes isOwned and prices.
                  showSuccessBanner={false}
                  discountInformation={toDiscountInformation(item)}
                />
              </Fragment>
            )}
          </div>
        </div>
      </div>
    </li>
  );
};

export default StoreItemCard;
