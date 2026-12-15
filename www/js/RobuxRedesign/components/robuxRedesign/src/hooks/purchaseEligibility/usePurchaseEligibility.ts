/* eslint-disable no-void */
import { useCallback, useContext, useEffect, useState } from "react";
import { getCurrentUser } from "@rbx/www-common/user/client";
import { useTranslations } from "@rbx/www-common/i18n";
import { RequirementType } from "@rbx/user-settings/enums/userSettingsEnums";
import { useToast } from "@rbx/payments/components";
import { startAccessManagementUpsell } from "@rbx/www-common/access-management-upsell";
import {
  checkUserPurchaseSetting,
  UserPurchaseSettingFailureReason,
} from "../../services/paymentsGatewayService";
import { getConsentRequest as getConsentRequiredRequest } from "../../services/parentalControlsService";
import { getEnablePurchasesSetting } from "../../services/userSettingsService";
import { getTexasU18VPCOptimizationFlowPolicy } from "../../services/guacService";
import { SETTING_CHANGE_AMP_NAMESPACE } from "../../constants";
import { BuyRobuxPageContext } from "../../contexts/BuyRobuxPageContext";
import { ModalContext } from "../../contexts/ModalContext";
import { TrackingContext } from "../../contexts/TrackingContext";
import { trackCounter, trackError } from "../../observability";
import { getIsNativePurchasePlatform, getIsWebCheckoutPlatform } from "../../utils/platform";
import type { PurchaseStepOutcome } from "../../types/purchaseStepOutcome";

/** Whether the user may buy, and if not, what the check did instead. */
export type PurchaseEligibility =
  | { isEligible: true }
  | {
      isEligible: false;
      outcome: Extract<PurchaseStepOutcome, { kind: "failed" | "modal" }>;
    };

function getViolationLabel(violation: UserPurchaseSettingFailureReason) {
  switch (violation) {
    case UserPurchaseSettingFailureReason.FraudPaymentAuthorizationAttempt:
      return "Label.Sublabel.FraudPaymentAbuse";
    case UserPurchaseSettingFailureReason.FraudVirtualEconomyAbuse:
      return "Label.Sublabel.FraudVirtualEconomyAbuse";
    case UserPurchaseSettingFailureReason.FraudAbuseOfAffiliateSystem:
      return "Label.Sublabel.FraudAbuseOfTheAffiliateSystem";
    case UserPurchaseSettingFailureReason.FraudAttemptedUnauthorizedPaymentMethodUse:
      return "Label.Sublabel.FraudAttemptedUnauthorizedPaymentMethodUse";
    case UserPurchaseSettingFailureReason.FraudRepeatedRefundRequests:
      return "Label.Sublabel.FraudRepeatedRefundRequests";
    case UserPurchaseSettingFailureReason.FraudSuspiciousRefundRequests:
      return "Label.Sublabel.FraudSuspiciousRefundRequests";
    case UserPurchaseSettingFailureReason.FraudUnauthorizedPurchase:
      return "Label.Sublabel.FraudUnauthorizedPurchase";
    case UserPurchaseSettingFailureReason.FraudUseOfUnauthorizedOffPlatformTransactions:
      return "Label.Sublabel.FraudUseOfUnauthorizedOffPlatformTransactions";
    case UserPurchaseSettingFailureReason.FraudUseOfUnauthorizedPaymentMethod:
      return "Label.Sublabel.FraudUseOfUnauthorizedPaymentMethod";
    case UserPurchaseSettingFailureReason.FraudSuspiciousAccountPatterns:
      return "Label.Sublabel.FraudSuspiciousAccountPatterns";
    case UserPurchaseSettingFailureReason.FraudChargeback:
      return "Label.AbuseType.Chargeback";
    case UserPurchaseSettingFailureReason.None:
    case UserPurchaseSettingFailureReason.PurchaseNotEnabled:
    case UserPurchaseSettingFailureReason.SpendLimitExceeded:
      return "";
    default:
      return "Label.Sublabel.FraudPaymentAbuse";
  }
}

export function usePurchaseEligibility(): {
  isUserEligibleForPurchase: () => Promise<PurchaseEligibility>;
} {
  const { toastService } = useToast();
  const {
    purchaseDisabled: { openModal: openPurchaseDisabledModal },
  } = useContext(ModalContext);
  const { trackEconomicRestrictionErrorShown } = useContext(TrackingContext);
  const { deviceMeta } = useContext(BuyRobuxPageContext);
  const isNativePurchasePlatform = getIsNativePurchasePlatform(deviceMeta);
  const isWebCheckoutPlatform = getIsWebCheckoutPlatform(deviceMeta);

  const translatePremium = useTranslations("Feature.Premium");
  const translateNotApproved = useTranslations("Feature.NotApproved");
  const translatePurchaseError = useTranslations("IAPExperience.PurchaseError");

  const [vpcOptimizationEnabled, setVPCOptimizationEnabled] = useState<boolean | undefined>();

  const fetchParentalConsentRequiredForSettingUpdate = useCallback(async (): Promise<boolean> => {
    const userId = getCurrentUser()?.id;
    if (userId === undefined) {
      return false;
    }

    return Boolean(await getConsentRequiredRequest(userId, "UpdateUserSetting"));
  }, []);

  const fetchPurchasingDisabledBySelf = useCallback(async (): Promise<boolean> => {
    const enablePurchasesSetting = await getEnablePurchasesSetting();
    if (!enablePurchasesSetting?.enablePurchases) {
      return false;
    }

    const { currentValue, options } = enablePurchasesSetting.enablePurchases;

    return (
      options?.some(
        ({ option: { optionValue }, requirement }) =>
          optionValue !== currentValue && requirement === RequirementType.SelfUpdateSetting,
      ) ?? false
    );
  }, []);

  const showVPCOptimization = useCallback(async (): Promise<void> => {
    const { texasU18VPCOptimizationEnabled, texasU18VPCOptimizationEnabledForEveryone } =
      await getTexasU18VPCOptimizationFlowPolicy();

    setVPCOptimizationEnabled(
      Boolean(texasU18VPCOptimizationEnabled && texasU18VPCOptimizationEnabledForEveryone),
    );
  }, []);

  const startAccessManagementUpsellFlow = useCallback(async (): Promise<void> => {
    try {
      const result = await startAccessManagementUpsell({
        ampRecourseData: {
          enablePurchases: "Enabled",
        },
        featureName: "CanChangeSetting",
        namespace: SETTING_CHANGE_AMP_NAMESPACE,
        isAsyncCall: false,
        usePrologue: true,
      });
      if (typeof result === "boolean") {
        trackCounter("AccessManagementUpsellResult", { result: String(result) });
      }
    } catch (e) {
      trackError("AccessManagementUpsellException", null, e);
    }
  }, []);

  const isUserEligibleForPurchase = useCallback(async (): Promise<PurchaseEligibility> => {
    // Only IOS/Android/UWP webview (native purchase) needs to respect this setting.
    // If on Desktop (web or UA), or not in app, we ignore this vpc setting for this page.
    // Desktop and not in app will be blocked at **payment method selection page**.
    if (isWebCheckoutPlatform || !isNativePurchasePlatform) {
      return { isEligible: true };
    }

    const userPurchaseSetting = await checkUserPurchaseSetting();
    if (!userPurchaseSetting) {
      trackCounter("PurchaseEligibilityFailedToFetch");
      toastService.warning(translatePremium("Heading.GeneralError"));
      return { isEligible: false, outcome: { kind: "failed", reason: "eligibilityCheckFailed" } };
    }

    if (userPurchaseSetting.expirationTimeInMinutes) {
      trackEconomicRestrictionErrorShown();

      const timeoutInHours = Math.ceil(userPurchaseSetting.expirationTimeInMinutes / 60);
      const violationTranslationKey = getViolationLabel(userPurchaseSetting.failureReason);
      const violation = translateNotApproved.has(violationTranslationKey)
        ? translateNotApproved(violationTranslationKey)
        : "";
      toastService.warning(
        timeoutInHours > 24
          ? translatePurchaseError("Text.EconomicRestrictionsDays", {
              day: Math.ceil(timeoutInHours / 24),
              violation,
            })
          : translatePurchaseError("Text.EconomicRestrictionsHours", {
              hour: timeoutInHours,
              violation,
            }),
      );
      trackCounter("EconomicRestrictionModalShown");
      return { isEligible: false, outcome: { kind: "failed", reason: "economicRestriction" } };
    }

    if (userPurchaseSetting.isEligible) {
      return { isEligible: true };
    }

    const parentalConsentRequiredForSettingUpdate =
      await fetchParentalConsentRequiredForSettingUpdate();
    const purchasingDisabledBySelf = await fetchPurchasingDisabledBySelf();

    if (
      vpcOptimizationEnabled &&
      !parentalConsentRequiredForSettingUpdate &&
      !purchasingDisabledBySelf &&
      userPurchaseSetting.failureReason === UserPurchaseSettingFailureReason.PurchaseNotEnabled
    ) {
      trackCounter("AccessManagementUpsellModalShown");
      // The purchase can't continue whatever the user does in the upsell, so don't wait for it.
      // eslint-disable-next-line @rbx/promises/prefer-query-mutation -- opens the upsell UI; it catches and tracks its own result
      void startAccessManagementUpsellFlow();
      return { isEligible: false, outcome: { kind: "modal", modal: "accessManagementUpsell" } };
    }

    if (
      vpcOptimizationEnabled &&
      purchasingDisabledBySelf &&
      userPurchaseSetting.failureReason === UserPurchaseSettingFailureReason.PurchaseNotEnabled
    ) {
      trackCounter("PurchaseDisabledModalShownDisabledBySelf");
      openPurchaseDisabledModal(vpcOptimizationEnabled, purchasingDisabledBySelf);
      return { isEligible: false, outcome: { kind: "modal", modal: "purchaseDisabled" } };
    }

    if (
      parentalConsentRequiredForSettingUpdate ||
      userPurchaseSetting.failureReason === UserPurchaseSettingFailureReason.PurchaseNotEnabled
    ) {
      trackCounter("PurchaseDisabledModalShownParentalConsent");
      openPurchaseDisabledModal(Boolean(vpcOptimizationEnabled), purchasingDisabledBySelf);
      return { isEligible: false, outcome: { kind: "modal", modal: "purchaseDisabled" } };
    }

    // If this is reached, this means the user is generically ineligible
    trackCounter("PurchaseEligibility", {
      failureReason: userPurchaseSetting.failureReason,
    });
    toastService.warning(translatePremium("Heading.GeneralError"));
    return { isEligible: false, outcome: { kind: "failed", reason: "ineligible" } };
  }, [
    trackEconomicRestrictionErrorShown,
    toastService,
    translatePremium,
    translateNotApproved,
    translatePurchaseError,
    fetchParentalConsentRequiredForSettingUpdate,
    fetchPurchasingDisabledBySelf,
    vpcOptimizationEnabled,
    startAccessManagementUpsellFlow,
    openPurchaseDisabledModal,
    isNativePurchasePlatform,
    isWebCheckoutPlatform,
  ]);

  useEffect(() => {
    void showVPCOptimization();
  }, [showVPCOptimization]);

  return {
    isUserEligibleForPurchase,
  };
}
