import { EventType, ProductType } from "@rbx/client-subscriptions-api/v2";
import { navigateToDeepLink } from "@rbx/core-scripts/deep-link";

import { getDomainInfo } from "./getDomainInfo";

/** Set to "true" on the landing page url by app versions whose campaign deep link can refresh eligibility. */
export const PLUS_DAYS_QUERY_PARAM = "plusDays";

/** Opens the standalone Plus Days spotlight page, at `/plus?days`. */
export const PLUS_DAYS_PAGE_QUERY_PARAM = "days";

export const PLUS_DAYS_EVENT_TYPE = EventType.TurkeyTrot;
export const PLUS_DAYS_PRODUCT_TYPE = ProductType.Blackbird;

/** Last day of Plus Days' free Plus. */
export const PLUS_DAYS_FREE_UNTIL = new Date(2026, 11, 7);

// The Plus Week product each environment's Plus Days event grants, by domain name.
const PLUS_DAYS_PRODUCT_IDS: Partial<Record<string, string>> = {
  roblox: "149910181963235540",
  sitetest1: "3401490850583284716",
};

// Without refresh, the deep link reuses the eligibility the app fetched before the claim and opens Home instead.
export const PLUS_DAYS_TAB_DEEP_LINK = "roblox://navigation/campaign?refresh=true";

export const getPlusDaysProductId = (hostname: string): string | undefined => {
  try {
    return PLUS_DAYS_PRODUCT_IDS[getDomainInfo(hostname).domainName];
  } catch {
    return undefined;
  }
};

export const readPlusDaysSupport = (search: string): boolean =>
  new URLSearchParams(search).get(PLUS_DAYS_QUERY_PARAM) === "true";

export const navigateToPlusDaysTab = () => navigateToDeepLink(PLUS_DAYS_TAB_DEEP_LINK);
