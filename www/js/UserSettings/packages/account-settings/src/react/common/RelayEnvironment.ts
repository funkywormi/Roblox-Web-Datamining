import { createSettingsSurfaceEnvironment } from "@rbx/account-settings-entry-points/settingsSurface";

// The settings surfaces on these pages use this environment instead of their own, so the pages
// and their surfaces share one store: a write on a surface updates the page's queries too.
export const RelayEnvironment = createSettingsSurfaceEnvironment();
