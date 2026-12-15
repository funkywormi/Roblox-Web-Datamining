import "./src/main.css";
import Roblox from "Roblox";
import { authenticatedUser } from "header-scripts";
import ready from "@rbx/core-scripts/util/ready";
import environmentUrls from "@rbx/environment-urls";
import "@rbx/authentication/forgotCredentials/css/forgotCredentials.css";
import "@rbx/authentication/forgotCredentials/css/securityNotification.css";

export const accountRecoveryContainerId = "account-recovery";

// The page emits `forgot-credentials-web-app`; the other id is kept because the Angular
// entry accepted either.
export const getHostElement = (): HTMLElement | null =>
  document.getElementById("forgot-credentials-container") ??
  document.getElementById("forgot-credentials-web-app");

export const mountAccountRecovery = (): void => {
  const host = getHostElement();
  if (host == null) {
    return;
  }

  let target = document.getElementById(accountRecoveryContainerId);
  if (target == null) {
    target = document.createElement("div");
    target.id = accountRecoveryContainerId;
    host.appendChild(target);
  }

  Roblox.AccountRecovery.renderComponent(accountRecoveryContainerId);
};

if (authenticatedUser.isUnder13) {
  window.location.href = `${environmentUrls.websiteUrl}/home`;
}

ready(mountAccountRecovery);
