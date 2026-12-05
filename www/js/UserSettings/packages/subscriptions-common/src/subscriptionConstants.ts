import environmentUrls from "@rbx/environment-urls";

export const ONE_ROBUX_IN_MICROS = 1_000_000;

/** The introductory VT discount is a fixed 60-day offer regardless of the product's billing period. */
export const INTRODUCTORY_DISCOUNT_DAYS = 60;

/** Terms every subscribe CTA links to. Not the Referral Program terms, which are their own page. */
export const SUBSCRIPTION_TERMS_URL = `${environmentUrls.websiteUrl}/info/terms`;

/**
 * Referrer and recipient each get this many Robux on conversion. Hardcoded until the referral
 * backend owns the reward configuration.
 */
export const REFERRAL_REWARD_ROBUX = 100;

/** Query flag that opens the referrer dashboard on `/plus` (no nested router). */
export const PLUS_REFERRALS_QUERY_PARAM = "referrals";

/**
 * Canonical destination for nav, home, notifications, and the Plus invite card. Not
 * `/premium/membership`, which redirects to `/plus` and drops query params on the way.
 */
export const PLUS_REFERRALS_PATH = `/plus?${PLUS_REFERRALS_QUERY_PARAM}`;
