/** Identifies the EDP store to the account settings (VLOP PRD 6E). */
export const STORE_SURFACE_KEY = "ExperienceDetails_Store";

/**
 * Guac app-policy field: the user can see the Personalized recommendations settings. Backed by
 * ShouldShowManageRecommendationsSettings, the same AMP rule as the settings tab's gate.
 */
export const SETTINGS_POLICY_FIELD = "showInContextPersonalizedRecommendationsSettings";

/**
 * Guac app-policy field for the 6E surface. Backed by the AMP rule
 * ShouldShowInContextPersonalizedRecommendationsExperienceDetailsStore.
 */
export const STORE_SURFACE_POLICY_FIELD =
  "showInContextPersonalizedRecommendationsExperienceDetailsStore";

/** The server-rendered game passes header, where the store renders the passes menu. */
export const GAME_PASSES_HEADER_SELECTOR = "#rbx-game-passes > .container-header";
