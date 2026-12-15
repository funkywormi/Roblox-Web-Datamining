import React, { type ReactNode } from "react";
import { useSnackbar } from "@rbx/user-settings";
import { SettingSnackbarContext } from "@rbx/account-settings-entry-points/settingsSurface";

/** Shows the settings surface's messages in the page's snackbar, so that the page has only one. */
const SettingSnackbarBridge = ({ children }: { children: ReactNode }): JSX.Element => {
  const { snackbarService } = useSnackbar();
  return (
    <SettingSnackbarContext.Provider value={snackbarService}>
      {children}
    </SettingSnackbarContext.Provider>
  );
};

export default SettingSnackbarBridge;
