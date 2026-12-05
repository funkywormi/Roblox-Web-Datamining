// No analytics service import: the Next.js server builds the inline page view with this too.

export type TrackingContextMetadataInput = {
  applePayAvailability: boolean | undefined;
  ctx: string | undefined;
  limitedTimeBonusItemIds: readonly string[];
  paymentSessionId: string | undefined;
  personalizedBonusItem: number | undefined;
  robuxBalance: number | null | undefined;
  robuxPackageIds: readonly string[];
  sectionNames: readonly string[];
  subscriptionProductIds: readonly string[];
};

/**
 * The metadata every Buy Robux flow event carries. Values must be strings: the warehouse drops all
 * metadata on an event if any value is not.
 */
export const getTrackingContextMetadata = ({
  applePayAvailability,
  ctx,
  limitedTimeBonusItemIds,
  paymentSessionId,
  personalizedBonusItem,
  robuxBalance,
  robuxPackageIds,
  sectionNames,
  subscriptionProductIds,
}: TrackingContextMetadataInput): Record<string, string> => ({
  applePayAvailability: applePayAvailability?.toString() ?? "",
  // Entry-point context from the `ctx` URL param (e.g. "redirect");
  // empty when absent, matching the sibling fields.
  ctx: ctx ?? "",
  limitedTimeBonusItemIds: limitedTimeBonusItemIds.toString(),
  // Unauth: empty string so impression events still fire.
  paymentSessionId: paymentSessionId ?? "",
  personalizedBonusItem: personalizedBonusItem?.toString() ?? "",
  robuxBalance: robuxBalance?.toString() ?? "",
  robuxPackageIds: robuxPackageIds.toString(),
  sectionNames: sectionNames.toString(),
  subscriptionProductIds: subscriptionProductIds.toString(),
});
