import {
  PERSONALIZED_RECOMMENDATIONS_SURFACE_KEYS,
  usePersonalizedRecommendationsGate,
} from "@rbx/personalized-recommendations-menu";

/**
 * Surface key and gate for the catalog header's Personalized recommendations menu. A keyword means
 * avatar item search results (Search_Marketplace); otherwise this is the marketplace home
 * (Marketplace_Home). Each has its own gate.
 */
export const useCatalogPersonalizedRecommendationsMenu = (
  keyword: string | null | undefined,
): { surfaceKey: string; show: boolean } => {
  const surface = keyword ? "catalogSearch" : "catalog";
  const show = usePersonalizedRecommendationsGate(surface);
  return { surfaceKey: PERSONALIZED_RECOMMENDATIONS_SURFACE_KEYS[surface], show };
};
