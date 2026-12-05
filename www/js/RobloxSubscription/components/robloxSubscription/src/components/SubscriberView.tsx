import { isReferralEnabled as isPlusReferralRolloutEnabled } from "@rbx/core-scripts/meta/subscription";
import { useTranslation } from "@rbx/core-scripts/react";
import {
  PendingPlanChangeBanner,
  RobloxPlusHeading,
  RobloxPlusGiftItemUpsellBanner,
  RobloxPlusFreeTrialBanner,
  useSenderReferralEligibility,
} from "@rbx/subscriptions-common";
import { useMemo } from "react";

import ActionPanel from "./ActionPanel";
import DiscountTierProgressCard from "./DiscountTierProgressCard";
import InteractWithPlusSection from "./InteractWithPlusSection";
import ManageButton from "./ManageButton";
import PlusDaysItemBanner from "./PlusDaysItemBanner";
import PlusReferralShareCard from "./PlusReferralShareCard";
import PlusUpgradeBanner from "./PlusUpgradeBanner";
import SavingsDashboard from "./SavingsDashboard";
import SubscriberStatusSummary from "./SubscriberStatusSummary";
import SubscriptionBenefitsDisplay from "./SubscriptionBenefitsDisplay";
import { useOwnsGiftItem } from "../hooks/useOwnsGiftItem";
import { usePlusDaysItem } from "../hooks/usePlusDaysItem";
import { resolveDiscountTier } from "../utils/discountTier";
import {
  GIFT_ITEM,
  navigateToGiftItemAvatarEditor,
  navigateToGiftItemDetails,
} from "../utils/giftItemNavigation";
import { calculateCurrentPeriodIndex } from "../utils/subscriptionDates";
import { getFeatureConfig } from "../utils/subscriptionProductInfo";

import type { GetRobloxPlusUserBenefitsResponse } from "@rbx/client-roblox-subscriptions-api/v1";
import type { SubscriptionProductInfo, Subscription } from "@rbx/client-subscriptions-api/v2";
import type { DeviceMeta } from "@rbx/core-scripts/meta/device";
import type { FC } from "react";

// Keep the promotion implementation available for a future rerun without rendering it currently.
const SUBSCRIBER_GIFT_BANNER_CONFIG = {
  enabled: false,
};

export type SubscriberViewProps = {
  deviceMeta: DeviceMeta;
  robloxSubscriptionProduct: SubscriptionProductInfo;
  robloxSubscriptionMembership: Subscription;
  robloxPlusUserBenefits: GetRobloxPlusUserBenefitsResponse | undefined;
  isEntrypointDisabled: boolean;
  isFaeFreeTrial: boolean;
  shouldDeeplinkToReferral: boolean;
  /** Set when the server offers the membership an upgrade. */
  upgradeProduct?: SubscriptionProductInfo;
  onMobilePurchaseInitiated?: () => void;
  onOpenReferrals: () => void;
};

const SubscriberView: FC<SubscriberViewProps> = ({
  deviceMeta,
  robloxSubscriptionProduct,
  robloxSubscriptionMembership,
  robloxPlusUserBenefits,
  isEntrypointDisabled,
  isFaeFreeTrial,
  shouldDeeplinkToReferral,
  upgradeProduct,
  onMobilePurchaseInitiated,
  onOpenReferrals,
}) => {
  const { translate } = useTranslation();
  const { eligibility: senderEligibility } = useSenderReferralEligibility();
  const isUpgradeable = upgradeProduct !== undefined;
  const savedRobux = robloxPlusUserBenefits?.robuxSavedWithPlus;
  const itemsBoughtWithDiscountCount = robloxPlusUserBenefits?.itemsBoughtWithPlusDiscount;
  const privateServersCreatedCount = robloxPlusUserBenefits?.privateServersCreatedForFree;
  const robuxSentToFriendsCount = robloxPlusUserBenefits?.robuxSentToFriends;

  const freeTrialOffer = useMemo(
    () => robloxSubscriptionMembership.activeOffers.find(o => o.offerType === "FreeTrial"),
    [robloxSubscriptionMembership.activeOffers],
  );
  const hasFreeTrial = freeTrialOffer != null;

  // Paid-tenure start from the backend: trial end for weekly trials, else activation. The step-up
  // countdown and period index measure from here. Nullable on endpoints that don't compute it.
  const paidTenureStartTimestampMs =
    robloxSubscriptionMembership.paidTenureStartTimestampMs ?? undefined;

  // TODO(SUBS-4071): fetch current period index from membership endpoint
  const currentPeriodIndex = useMemo(
    () =>
      calculateCurrentPeriodIndex(
        paidTenureStartTimestampMs ?? robloxSubscriptionMembership.activationTimestampMs,
        robloxSubscriptionMembership.periodType,
        robloxSubscriptionMembership.nextRenewalTimestampMs,
        Date.now(),
      ),
    [
      paidTenureStartTimestampMs,
      robloxSubscriptionMembership.activationTimestampMs,
      robloxSubscriptionMembership.nextRenewalTimestampMs,
      robloxSubscriptionMembership.periodType,
    ],
  );

  const discountTier = useMemo(
    () =>
      resolveDiscountTier(
        getFeatureConfig(robloxSubscriptionProduct),
        robloxSubscriptionMembership.productTypeMembershipDetails
          .robloxSubscriptionMembershipDetails?.features.virtualTransactionDiscountTierId,
        currentPeriodIndex,
      ),
    [
      robloxSubscriptionProduct,
      robloxSubscriptionMembership.productTypeMembershipDetails,
      currentPeriodIndex,
    ],
  );
  const currentDiscountPercent = discountTier.current?.discountPercent ?? 0;
  const { data: ownsGiftItem } = useOwnsGiftItem(SUBSCRIBER_GIFT_BANNER_CONFIG.enabled);
  const plusDaysItem = usePlusDaysItem();

  return (
    <div className="flex flex-col items-center">
      <div className="margin-top-[48px] padding-x-xlarge content-emphasis gap-y-xxlarge width-full large:max-width-[792px] flex flex-col">
        {SUBSCRIBER_GIFT_BANNER_CONFIG.enabled && ownsGiftItem === true && (
          <RobloxPlusGiftItemUpsellBanner
            body={translate("Description.BannerBodyUnboxed")}
            equipText={translate("Action.BannerEquip")}
            title={translate("Description.BannerTitleUnboxed")}
            onEquip={() => {
              navigateToGiftItemAvatarEditor().catch(() => undefined);
            }}
            onItemDetailsClick={() => {
              navigateToGiftItemDetails(GIFT_ITEM).catch(() => undefined);
            }}
          />
        )}
        {isFaeFreeTrial && (
          <RobloxPlusFreeTrialBanner
            body={translate("Subtext.FreeTrialBanner", {
              date: new Date(robloxSubscriptionMembership.expirationTimestampMs).toLocaleDateString(
                undefined,
                { day: "2-digit", month: "short", year: "numeric" },
              ),
            })}
            title={translate("Header.FreeTrialBannerTitle")}
          />
        )}
        <div className="gap-y-small large:items-center flex flex-col">
          <RobloxPlusHeading />
          <SubscriberStatusSummary
            activationTimestampMs={robloxSubscriptionMembership.activationTimestampMs}
            expirationTimestampMs={robloxSubscriptionMembership.expirationTimestampMs}
            hasFreeTrial={hasFreeTrial}
            isUpgradeable={isUpgradeable}
            nextRenewalTimestampMs={robloxSubscriptionMembership.nextRenewalTimestampMs}
          />
          {
            // Keep the existing 8px gap when the banner is hidden.
            <div className="width-full gap-xlarge flex flex-col">
              {upgradeProduct && !isEntrypointDisabled && (
                <PlusUpgradeBanner
                  deviceMeta={deviceMeta}
                  upgradeProduct={upgradeProduct}
                  onMobilePurchaseInitiated={onMobilePurchaseInitiated}
                />
              )}
              <PendingPlanChangeBanner
                nextRenewalTimestampMs={robloxSubscriptionMembership.nextRenewalTimestampMs}
                subscriptionId={robloxSubscriptionMembership.subscriptionId}
              />
              <DiscountTierProgressCard
                activationTimestampMs={robloxSubscriptionMembership.activationTimestampMs}
                currentDiscountPercent={currentDiscountPercent}
                // An upgradeable member is asked to upgrade, not to stay subscribed.
                isCancelled={
                  !isUpgradeable &&
                  (robloxSubscriptionMembership.nextRenewalTimestampMs === null ||
                    robloxSubscriptionMembership.nextRenewalTimestampMs === 0)
                }
                nextDiscount={discountTier.next}
                periodType={robloxSubscriptionMembership.periodType}
                trialEndTimestampMs={paidTenureStartTimestampMs}
              />
              {plusDaysItem.assetId !== undefined && (
                <PlusDaysItemBanner
                  assetId={plusDaysItem.assetId}
                  isClaimed={plusDaysItem.isClaimed}
                  isClaiming={plusDaysItem.isClaiming}
                  name={plusDaysItem.name}
                  onClaim={plusDaysItem.claim}
                />
              )}
            </div>
          }
        </div>
        <div className="flex flex-col gap-y-[32px]">
          {/* The invite card is the rail's only item today, so the whole section goes away with
              it rather than leaving a heading above an empty carousel. */}
          {isPlusReferralRolloutEnabled() && senderEligibility === "Eligible" ? (
            <InteractWithPlusSection>
              <PlusReferralShareCard
                shouldDeeplinkToReferral={shouldDeeplinkToReferral}
                onOpenDashboard={onOpenReferrals}
              />
            </InteractWithPlusSection>
          ) : null}
          <SavingsDashboard
            currentDiscountPercent={currentDiscountPercent}
            itemsBoughtWithDiscountCount={itemsBoughtWithDiscountCount}
            privateServersCreatedCount={privateServersCreatedCount}
            robuxSentToFriendsCount={robuxSentToFriendsCount}
            savedRobux={savedRobux}
          />
          <SubscriptionBenefitsDisplay
            currentDiscountPercent={currentDiscountPercent}
            deviceMeta={deviceMeta}
            featureConfig={getFeatureConfig(robloxSubscriptionProduct)}
            freeTrialOffer={freeTrialOffer}
          />
          <ActionPanel>
            <div className="gap-y-medium flex flex-col">
              <ManageButton robloxSubscriptionProduct={robloxSubscriptionProduct} />
            </div>
          </ActionPanel>
        </div>
      </div>
    </div>
  );
};

export default SubscriberView;
