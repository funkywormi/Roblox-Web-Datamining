/**
 * Surface keys passed to `openAccountSettings`. Web, Lua, and SDUI share these values, and they
 * have no platform prefix. Source: the VLOP In-context Release Tracker.
 */
export const PERSONALIZED_RECOMMENDATIONS_SURFACE_KEYS = {
  /** 3C / 4A Marketplace home. */
  catalog: "Marketplace_Home",
  /** 3G Avatar item search results. */
  catalogSearch: "Search_Marketplace",
  /** 3D Item Details page. */
  itemDetails: "Marketplace_ItemDetails",
  /** 3K Inventory recommendations. The tracker spells it this way; keep it in sync with the tracker. */
  inventory: "Avartar_Inventory",
  /** 3J / 4C Avatar Editor. */
  avatar: "Avatar_Editor",
} as const;

export type PersonalizedRecommendationsSurface =
  keyof typeof PERSONALIZED_RECOMMENDATIONS_SURFACE_KEYS;
