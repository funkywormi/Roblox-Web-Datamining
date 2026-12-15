import type { PersonalizedRecommendationsSurface } from "@rbx/personalized-recommendations-menu";
import recommendationsConstants from "./recommendationsConstants";

const { pageNames } = recommendationsConstants;

// The one carousel serves several pages, each with its own AMP gate and settings surface key.
// Pages not listed get no menu: Avatar renders its own carousel and Favorites has no entrypoint.
const surfaceByPageName: Record<string, PersonalizedRecommendationsSurface> = {
  [pageNames.catalogItem]: "itemDetails",
  [pageNames.bundleDetails]: "itemDetails",
  [pageNames.inventory]: "inventory",
};

export const getPersonalizedRecommendationsSurface = (
  pageName: string,
): PersonalizedRecommendationsSurface | undefined => surfaceByPageName[pageName];
