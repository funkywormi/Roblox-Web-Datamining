import { getUrlWithLocale } from "@rbx/core-scripts/util/url";

export const giftCardTermsURL = "http://www.roblox.com/giftcardterms";

export const privacyPolicyURL = (locale: string) => {
  return getUrlWithLocale("/info/privacy", locale);
};

export const termsOfUseURL = (locale: string) => {
  return getUrlWithLocale("/info/terms", locale);
};
