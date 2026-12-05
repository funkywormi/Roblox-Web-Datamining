// Identity attributes set by tracked DOM nodes. The intersection observer reads
// identity from these so we never depend on DOM render order matching the order
// of any source-data array. Any element on the page can opt in by carrying one
// of these attributes (a Section, or a button in the Header).
export const SECTION_TYPE_ATTR = "data-section-type";
export const PRODUCT_ID_ATTR = "data-product-id";
// Subscription products carry both an id and a product-type (e.g., PRODUCT_TYPE_ROBLOX_PLUS).
export const SUBSCRIPTION_PRODUCT_ID_ATTR = "data-subscription-product-id";
export const SUBSCRIPTION_PRODUCT_TYPE_ATTR = "data-subscription-product-type";

// The observer's dispatch table and the query selector both derive from this, so
// adding a tracked entity type is a new attribute here plus a new dispatch entry.
export const IMPRESSION_TRACKING_ATTRS = [
  SECTION_TYPE_ATTR,
  PRODUCT_ID_ATTR,
  SUBSCRIPTION_PRODUCT_ID_ATTR,
] as const;

export const IMPRESSION_TRACKING_SELECTOR = IMPRESSION_TRACKING_ATTRS.map(attr => `[${attr}]`).join(
  ", ",
);

// 50% balances reliability with avoiding false positives. Lower than 65% because
// section elements can be tall (they include banners).
export const IMPRESSION_INTERSECTION_THRESHOLD = 0.5 as const;

export const IMPRESSION_DEBOUNCE_MS = 250 as const;
