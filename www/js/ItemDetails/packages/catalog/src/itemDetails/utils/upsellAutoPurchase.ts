// The legacy item page started this from ItemDetail.cshtml when the buyer returned from the
// Robux upsell (`?UpsellUuid=`). The React item page replaced that view and dropped the call,
// so the item was never purchased after the upsell. Path prefixes match the upsell service's
// `validateEnvSettings` checks.

const UPSELL_UUID_PARAM = "UpsellUuid";
const CATALOG_ITEM_PAGE_PREFIX = "/catalog/";
const BUNDLE_ITEM_PAGE_PREFIX = "/bundles/";

type UpsellAutoPurchaseService = {
  initiateAutoPurchase?: (itemAbsolutePath: string) => Promise<void>;
};

export function isUpsellAutoPurchaseReturn(pathname: string, search: string): boolean {
  const query = search.startsWith("?") ? search.slice(1) : search;
  const upsellUuid = new URLSearchParams(query).get(UPSELL_UUID_PARAM);
  if (!upsellUuid) {
    return false;
  }
  return (
    pathname.startsWith(CATALOG_ITEM_PAGE_PREFIX) || pathname.startsWith(BUNDLE_ITEM_PAGE_PREFIX)
  );
}

function readUpsellAutoPurchaseService(): UpsellAutoPurchaseService | undefined {
  const roblox = (
    window as Window & {
      Roblox?: { ItemPurchaseUpsellService?: UpsellAutoPurchaseService };
    }
  ).Roblox;
  return roblox?.ItemPurchaseUpsellService;
}

/** Starts the return-from-upsell purchase. False when the upsell bundle has not registered yet. */
export function startUpsellAutoPurchase(pathname: string): boolean {
  const service = readUpsellAutoPurchaseService();
  if (!service?.initiateAutoPurchase) {
    return false;
  }
  // Call on the instance. initiateAutoPurchase is a class method and reads `this`.
  service.initiateAutoPurchase(pathname).catch(() => undefined);
  return true;
}
