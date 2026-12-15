import { EnvironmentUrls } from "@rbx/environment-urls";
import { isAvailable as canUseCrossTabStorage } from "@rbx/www-common/cross-tab-communication/pubsub";
import type { SsoProvider } from "../types/ssoTypes";
import { clearSsoRedirectHandoff, saveSsoRedirectHandoff } from "../ssoRedirectHandoff";
import { authFailureReason, type AuthFlowTelemetry } from "../telemetry/authFlowTelemetry";
import {
  sendSsoClientErrorEvent,
  ssoClientErrorReasons,
  ssoTelemetryMethods,
  startSsoAttempt,
} from "./ssoTelemetryService";

export type { SsoProvider } from "../types/ssoTypes";

export type SsoIdentityProviderIds = Partial<Record<SsoProvider, number>>;

const supportedProviders: readonly SsoProvider[] = ["google", "apple"];
const webRedirectIntentId = "web-redirect";
const popupWidth = 480;
const popupHeight = 720;

// The handler enables opt-in only after it has subscribed to the handoff.
let linkCandidateHandlerReady = false;

export const setLinkCandidateHandlerReady = (ready: boolean): void => {
  linkCandidateHandlerReady = ready;
};

// Likewise for the SSO login challenge: the callback only stops for it when this tab can finish it.
let loginChallengeHandlerReady = false;

export const setLoginChallengeHandlerReady = (ready: boolean): void => {
  loginChallengeHandlerReady = ready;
};

const buildCenteredPopupFeatures = (): string => {
  // window.open positions on the whole virtual desktop, so center within the
  // monitor's available area including its availLeft/availTop offset.
  // availLeft/availTop are non-standard and absent from TS's Screen type.
  const screen = window.screen as Screen & {
    availLeft?: number;
    availTop?: number;
  };
  const { availLeft = 0, availTop = 0, availWidth, availHeight } = screen;
  const left = Math.round(availLeft + (availWidth - popupWidth) / 2);
  const top = Math.round(availTop + (availHeight - popupHeight) / 2);
  return `width=${popupWidth},height=${popupHeight},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no`;
};

const isSupportedProvider = (provider: string): provider is SsoProvider =>
  supportedProviders.includes(provider as SsoProvider);

export const getAuthApiUrl = (): string => EnvironmentUrls.authApi.replace(/\/+$/, "");

export const isValidIdentityProviderId = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

export const buildSsoOAuthInitUrl = (
  provider: SsoProvider,
  identityProviderIds: SsoIdentityProviderIds,
  supportsLinkCandidate = false,
  supportsChallenge = false,
): string => {
  if (!isSupportedProvider(provider)) {
    throw new Error(`Unsupported SSO provider: ${String(provider)}`);
  }

  const identityProviderId = identityProviderIds[provider];
  if (!isValidIdentityProviderId(identityProviderId)) {
    throw new Error(`Missing or invalid identity provider ID for ${provider}`);
  }

  return `${getAuthApiUrl()}/v1/external/${identityProviderId}/sso/oauth/init?postAuthenticationIntentId=${webRedirectIntentId}${supportsLinkCandidate ? "&supportsLinkCandidate=true" : ""}${supportsChallenge ? "&supportsChallenge=true" : ""}`;
};

/**
 * `ctx` is the event context of the page the user started from, and `telemetry` is that page's
 * auth flow telemetry. The outcome isn't reported here: authentication completes in the SSO
 * popup, and its handoff message settles the attempt. Returns whether the page itself is leaving
 * for the provider, which happens only when the popup can't be used.
 */
export const redirectToSsoProvider = (
  provider: SsoProvider,
  identityProviderIds: SsoIdentityProviderIds,
  ctx: string,
  telemetry: AuthFlowTelemetry,
  navigate: (url: string) => boolean = url => {
    clearSsoRedirectHandoff();
    const redirectInCurrentTab = (): void => {
      const savedHandoff = saveSsoRedirectHandoff({ provider, ctx, startedAt: Date.now() });
      const canResume = linkCandidateHandlerReady && savedHandoff;
      // Only the popup has a listening tab that can complete the login challenge.
      window.location.assign(buildSsoOAuthInitUrl(provider, identityProviderIds, canResume));
    };

    if ((linkCandidateHandlerReady || loginChallengeHandlerReady) && !canUseCrossTabStorage()) {
      redirectInCurrentTab();
      return true;
    }
    const popup = window.open(url, "roblox-sso", buildCenteredPopupFeatures());
    if (popup == null) {
      try {
        sendSsoClientErrorEvent(ctx, provider, ssoClientErrorReasons.popupBlocked);
      } finally {
        redirectInCurrentTab();
      }
      return true;
    }
    return false;
  },
): boolean => {
  const method = ssoTelemetryMethods[provider];
  telemetry.primaryActionClicked(method);

  let url: string;
  try {
    url = buildSsoOAuthInitUrl(
      provider,
      identityProviderIds,
      linkCandidateHandlerReady,
      loginChallengeHandlerReady,
    );
  } catch (error) {
    telemetry.submissionBlocked(method, authFailureReason.clientValidation);
    sendSsoClientErrorEvent(ctx, provider, ssoClientErrorReasons.invalidConfig);
    throw error;
  }
  telemetry.requestStarted(method);
  startSsoAttempt(provider, ctx, telemetry);
  return navigate(url);
};
