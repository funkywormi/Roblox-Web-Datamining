import { dataStores } from "@rbx/core-scripts/legacy/core-roblox-utilities";

/** Preserves a returnUrl game intent when a sign up form mounts. */
export const saveSignupGameIntent = (): void => {
  try {
    dataStores.authIntentDataStore.saveGameIntentFromReturnUrl();
  } catch (e) {
    console.error("intent saving error: ", e);
  }
};
