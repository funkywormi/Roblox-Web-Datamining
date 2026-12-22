import { createContext } from "react";

/**
 * Path of the settings page that was opened, while the settings navigation is hidden. Back links
 * that lead above it are not shown. Undefined while the navigation is available.
 */
const SettingsNavigationRootContext = createContext<string | undefined>(undefined);

export default SettingsNavigationRootContext;
