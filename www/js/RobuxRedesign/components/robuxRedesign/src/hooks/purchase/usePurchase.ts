/* eslint-disable no-void */
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { window } from "@rbx/core-lib/browser";
import { trackCounter, trackError } from "../../observability";
import { TrackingContext } from "../../contexts/TrackingContext";
import { Product } from "../../types/buyRobuxPageData";
import { getIsNativePurchasePlatform, getIsWebCheckoutPlatform } from "../../utils/platform";
import { usePurchaseEligibility } from "../purchaseEligibility/usePurchaseEligibility";
import { usePurchaseWarning } from "../purchaseWarning/usePurchaseWarning";
import { QuickPay } from "../quickPay/useQuickPay";
import { BuyRobuxPageContext } from "../../contexts/BuyRobuxPageContext";
import { ModalContext } from "../../contexts/ModalContext";
import {
  PurchaseSpinnerContext,
  type PurchaseSpinnerAttempt,
} from "../../contexts/PurchaseSpinnerContext";
import {
  BuyRobuxPageSectionType,
  HandlePurchaseOptions,
  PurchaseContextProps,
} from "../../contexts/PurchaseContext";
import { SamsungPaymentMethods } from "../samsungPaymentMethods/useSamsungPaymentMethods";
import { loginRedirectService } from "../../services/loginRedirectService";
import { trackRedirectClickTime } from "../../utils/trackRedirectClickTime";
import { stampRedirectStartTsOnClick } from "../../utils/stampRedirectStartTs";
import { startNativePurchaseHandoffWatch } from "../../utils/nativePurchaseHandoff";
import type { PurchaseStepOutcome } from "../../types/purchaseStepOutcome";

export function usePurchase(
  {
    isQuickPay,
    markRedirectHandled: markQuickPayRedirectHandled,
    preparePaymentForQuickPay,
    shouldRedirectToPurchase: shouldRedirectToPurchaseForQuickPay,
  }: QuickPay,
  {
    markRedirectHandled: markSamsungRedirectHandled,
    shouldRedirectToPurchase: shouldRedirectToPurchaseForSamsung,
  }: SamsungPaymentMethods,
): PurchaseContextProps {
  const { getPurchaseUrl, redirect, shouldShowFirstTimePurchaseConsent, deviceMeta } =
    useContext(BuyRobuxPageContext);
  const isNativePurchasePlatform = getIsNativePurchasePlatform(deviceMeta);
  const isWebCheckoutPlatform = getIsWebCheckoutPlatform(deviceMeta);
  const {
    samsungPaymentMethods: { openModal: openSamsungPaymentMethodsModal },
    redirectError: { openModal: openRedirectErrorModal },
    firstTimePurchaseConsent: { openModal: openFirstTimePurchaseConsentModal },
  } = useContext(ModalContext);
  const { trackPurchase, trackRedirectClick } = useContext(TrackingContext);
  const { begin: beginPurchaseSpinner } = useContext(PurchaseSpinnerContext);

  const { isStoppedByPurchaseWarning } = usePurchaseWarning();
  const { isUserEligibleForPurchase } = usePurchaseEligibility();

  const [selectedProduct, setSelectedProduct] = useState<Product | undefined>();
  const [productSectionType, setProductSectionType] = useState<
    BuyRobuxPageSectionType | undefined
  >();
  const [isSubscriptionProduct, setIsSubscriptionProduct] = useState<boolean>(false);
  const [isBonusProduct, setIsBonusProduct] = useState<boolean>(false);
  const [purchaseUrl, setPurchaseUrl] = useState<string>("");
  const [pendingConsentPurchase, setPendingConsentPurchase] = useState<{
    product: Product;
    isSub: boolean;
    isBonus: boolean;
    sectionType?: BuyRobuxPageSectionType;
    // The tap's spinner attempt, which the effect that continues the purchase ends.
    attempt: PurchaseSpinnerAttempt;
  }>();
  // The parked purchase's attempt, so a newer tap can settle it in the same render.
  const parkedConsentAttemptRef = useRef<PurchaseSpinnerAttempt | undefined>(undefined);

  const purchaseProductPostPurchaseWarning = useCallback(
    (product: Product, isSub: boolean, url: string): PurchaseStepOutcome => {
      if (window === undefined) {
        return { kind: "failed", reason: "noWindow" };
      }

      if (isWebCheckoutPlatform) {
        trackCounter("DesktopPurchaseRedirect");
        window.location.href = url;
        return { kind: "handedOff", to: "webCheckout" };
      }

      if (!isNativePurchasePlatform) {
        trackCounter("UnsupportedPlatform");
        return { kind: "failed", reason: "unsupportedPlatform" };
      }

      startNativePurchaseHandoffWatch(deviceMeta, isSub, product.productId);
      trackCounter("MobilePurchaseRedirect");
      window.location.href = url;
      return { kind: "handedOff", to: "nativeStore" };
    },
    [deviceMeta, isNativePurchasePlatform, isWebCheckoutPlatform],
  );

  // Continues the purchase once the purchase warning modal is confirmed.
  const purchaseProductAfterPurchaseWarningModal = useCallback(
    (product: Product, isSub: boolean, url: string) => {
      beginPurchaseSpinner("warningConfirm")?.settle(
        purchaseProductPostPurchaseWarning(product, isSub, url),
      );
    },
    [beginPurchaseSpinner, purchaseProductPostPurchaseWarning],
  );

  const purchaseProductPostVerificationUpsell = useCallback(
    async (
      product: Product,
      isBonus: boolean,
      isSub: boolean,
      url: string,
    ): Promise<PurchaseStepOutcome> => {
      if (isQuickPay && !isSub) {
        return preparePaymentForQuickPay(product, isBonus, isSub);
      }

      const isStopped = await isStoppedByPurchaseWarning(
        product,
        isSub,
        url,
        purchaseProductAfterPurchaseWarningModal,
      );
      if (isStopped) {
        trackCounter("StoppedPurchaseWarning", { action: "PurchaseFlow" });
        return { kind: "modal", modal: "purchaseWarning" };
      }

      return purchaseProductPostPurchaseWarning(product, isSub, url);
    },
    [
      isQuickPay,
      preparePaymentForQuickPay,
      isStoppedByPurchaseWarning,
      purchaseProductAfterPurchaseWarningModal,
      purchaseProductPostPurchaseWarning,
    ],
  );

  const purchaseProductPostSamsung = useCallback(
    async (
      product: Product,
      isSub: boolean,
      isBonus: boolean,
      sectionType?: BuyRobuxPageSectionType,
    ): Promise<PurchaseStepOutcome> => {
      trackCounter("StartPurchase", { isQuickPay: isQuickPay ? "true" : "false" });
      trackPurchase(product, isSub, sectionType);
      const url = getPurchaseUrl(product, isSub);
      setPurchaseUrl(url);

      const eligibility = await isUserEligibleForPurchase();
      if (!eligibility.isEligible) {
        trackCounter("IneligiblePurchase");
        return eligibility.outcome;
      }

      return purchaseProductPostVerificationUpsell(product, isBonus, isSub, url);
    },
    [
      isQuickPay,
      trackPurchase,
      getPurchaseUrl,
      isUserEligibleForPurchase,
      purchaseProductPostVerificationUpsell,
    ],
  );

  const purchaseRedirectProduct = useCallback(
    ({ product, event, isSubscription }: HandlePurchaseOptions): PurchaseStepOutcome => {
      trackRedirectClickTime();
      if (!redirect) {
        event.preventDefault();
        trackCounter("UnexpectedPurchaseRedirectCall");
        return { kind: "failed", reason: "missingRedirect" };
      }

      if (redirect.url === "") {
        event.preventDefault();
        trackCounter("PurchaseRedirectUrlEmpty");
        redirect.refreshAuthTicket();
        openRedirectErrorModal();
        return { kind: "modal", modal: "redirectError" };
      }

      stampRedirectStartTsOnClick(event);

      const loginRedirectVersion = redirect.isInExperiment
        ? redirect.url.includes("/v2")
          ? "v2"
          : "v1"
        : undefined;
      trackRedirectClick({
        isSubscriptionRedirect: isSubscription,
        loginRedirectVersion,
        product,
      });

      redirect.refreshAuthTicket();
      return { kind: "handedOff", to: "redirectLink" };
    },
    [redirect, trackRedirectClick, openRedirectErrorModal],
  );

  type bool = boolean;

  const purchaseProductPostConsent = useCallback(
    async (
      product: Product,
      isSub: bool = false,
      isBonus: bool = false,
      sectionType?: BuyRobuxPageSectionType,
    ): Promise<PurchaseStepOutcome> => {
      setSelectedProduct(product);
      setProductSectionType(sectionType);
      setIsSubscriptionProduct(isSub);
      setIsBonusProduct(isBonus);

      if (deviceMeta.isSamsungGalaxyStoreApp) {
        openSamsungPaymentMethodsModal(product, isSub, isBonus);
        return { kind: "modal", modal: "samsungPaymentMethods" };
      }

      return purchaseProductPostSamsung(product, isSub, isBonus, sectionType);
    },
    [
      deviceMeta.isSamsungGalaxyStoreApp,
      openSamsungPaymentMethodsModal,
      purchaseProductPostSamsung,
    ],
  );

  const purchaseNonRedirectProduct = useCallback(
    async (
      product: Product,
      isSub: bool = false,
      isBonus: bool = false,
      sectionType?: BuyRobuxPageSectionType,
    ): Promise<void> => {
      const attempt = beginPurchaseSpinner("tap");
      if (!attempt) {
        return;
      }

      if (shouldShowFirstTimePurchaseConsent === false) {
        attempt.settle(await purchaseProductPostConsent(product, isSub, isBonus, sectionType));
        return;
      }

      if (shouldShowFirstTimePurchaseConsent === undefined) {
        trackCounter("FirstTimePurchaseConsentNotFetchedInTime");
        // The spinner keeps showing while consent loads. The effect that continues the purchase
        // once it loads ends the spinner. The last tap wins, so the purchase it replaces ends here.
        parkedConsentAttemptRef.current?.settle({ kind: "failed", reason: "replaced" });
        parkedConsentAttemptRef.current = attempt;
        setPendingConsentPurchase({ product, isSub, isBonus, sectionType, attempt });
        return;
      }

      openFirstTimePurchaseConsentModal(() => {
        const continuation = beginPurchaseSpinner("consentConfirm");
        void purchaseProductPostConsent(product, isSub, isBonus, sectionType).then(outcome => {
          continuation?.settle(outcome);
        });
      });
      attempt.settle({ kind: "modal", modal: "firstTimePurchaseConsent" });
    },
    [
      beginPurchaseSpinner,
      shouldShowFirstTimePurchaseConsent,
      openFirstTimePurchaseConsentModal,
      purchaseProductPostConsent,
    ],
  );

  const purchaseProduct: PurchaseContextProps["purchaseProduct"] = useCallback(
    purchaseOptions => {
      const { product, isRedirect, isSubscription, isBonus, sectionType, event } = purchaseOptions;
      if (isRedirect) {
        const attempt = beginPurchaseSpinner("redirectTap");
        if (!attempt) {
          event.preventDefault();
          return;
        }
        try {
          loginRedirectService.logLayerExposure();
        } catch (error: unknown) {
          trackError("LoginRedirectLayerExposureError", null, error);
        }
        attempt.settle(purchaseRedirectProduct(purchaseOptions));
      } else {
        void purchaseNonRedirectProduct(product, isSubscription, isBonus, sectionType);
      }
    },
    [beginPurchaseSpinner, purchaseRedirectProduct, purchaseNonRedirectProduct],
  );

  useEffect(() => {
    if (shouldShowFirstTimePurchaseConsent === undefined || !pendingConsentPurchase) {
      return;
    }

    setPendingConsentPurchase(undefined);
    parkedConsentAttemptRef.current = undefined;

    const { product, isSub, isBonus, sectionType, attempt } = pendingConsentPurchase;

    // The tap that parked this purchase left its spinner showing; this ends it.
    if (shouldShowFirstTimePurchaseConsent) {
      openFirstTimePurchaseConsentModal(() => {
        const continuation = beginPurchaseSpinner("consentConfirm");
        void purchaseProductPostConsent(product, isSub, isBonus, sectionType).then(outcome => {
          continuation?.settle(outcome);
        });
      });
      attempt.settle({ kind: "modal", modal: "firstTimePurchaseConsent" });
      return;
    }

    void purchaseProductPostConsent(product, isSub, isBonus, sectionType).then(outcome => {
      attempt.settle(outcome);
    });
  }, [
    beginPurchaseSpinner,
    shouldShowFirstTimePurchaseConsent,
    pendingConsentPurchase,
    openFirstTimePurchaseConsentModal,
    purchaseProductPostConsent,
  ]);

  useEffect(() => {
    if (!shouldRedirectToPurchaseForQuickPay || !selectedProduct) {
      return;
    }

    // The spinner ended when quick pay's modal opened; it shows again while the page navigates.
    beginPurchaseSpinner("quickPayRedirect")?.settle(
      purchaseProductPostPurchaseWarning(selectedProduct, isSubscriptionProduct, purchaseUrl),
    );
    markQuickPayRedirectHandled();
  }, [
    beginPurchaseSpinner,
    shouldRedirectToPurchaseForQuickPay,
    selectedProduct,
    purchaseProductPostPurchaseWarning,
    isSubscriptionProduct,
    purchaseUrl,
    markQuickPayRedirectHandled,
  ]);

  useEffect(() => {
    if (!shouldRedirectToPurchaseForSamsung || !selectedProduct) {
      return;
    }

    // The spinner ended when the Samsung payment methods modal opened; it shows again for the next
    // step.
    const attempt = beginPurchaseSpinner("samsungRedirect");
    void purchaseProductPostSamsung(
      selectedProduct,
      isSubscriptionProduct,
      isBonusProduct,
      productSectionType,
    ).then(outcome => {
      attempt?.settle(outcome);
    });
    markSamsungRedirectHandled();
  }, [
    beginPurchaseSpinner,
    shouldRedirectToPurchaseForSamsung,
    selectedProduct,
    purchaseProductPostSamsung,
    isSubscriptionProduct,
    isBonusProduct,
    productSectionType,
    markSamsungRedirectHandled,
  ]);

  return useMemo(
    () => ({
      selectedProduct,
      purchaseProduct,
      purchaseNonRedirectProduct,
    }),
    [selectedProduct, purchaseProduct, purchaseNonRedirectProduct],
  );
}
