import { TDeveloperProduct, TDeveloperProductResponseObject } from "../types/developerProductTypes";

export default function processDeveloperProductResult(
  item: TDeveloperProductResponseObject,
): TDeveloperProduct | null {
  if (
    !item?.ProductId ||
    item.PriceInRobux === null ||
    item.PriceInRobux === undefined ||
    !item.Name
  ) {
    return null;
  }
  return {
    productId: item.ProductId,
    name: item.displayName || item.Name,
    priceInRobux: item.PriceInRobux,
    Description: item.displayDescription || item.Description,
    iconImageAssetId: item.displayIcon,
    priceDiscountDetails: item.PriceDiscountDetails ?? null,
  };
}
