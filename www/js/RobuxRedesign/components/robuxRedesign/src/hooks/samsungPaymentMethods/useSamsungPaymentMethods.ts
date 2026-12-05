import { useCallback, useContext, useState } from "react";
import { UrlSearchParams } from "@rbx/core-lib/url";
import { window } from "@rbx/core-lib/browser";
import { Modals } from "../useModals";
import { TrackingContext } from "../../contexts/TrackingContext";
import { BuyRobuxPageContext } from "../../contexts/BuyRobuxPageContext";

export type SamsungPaymentMethods = {
  handleClose: () => void;
  handleSamsungPayClick: () => void;
  handleRedeemCreditClick: () => void;
  markRedirectHandled: () => void;
  shouldRedirectToPurchase: boolean;
};

export function useSamsungPaymentMethods({
  samsungPaymentMethods: { closeModal, product },
}: Modals): SamsungPaymentMethods {
  const {
    trackSamsungPaymentMethodsCancel,
    trackSamsungPaymentMethodsRedeemCreditClick,
    trackSamsungPaymentMethodsSamsungPayClick,
  } = useContext(TrackingContext);
  const { paymentSession } = useContext(BuyRobuxPageContext);
  const paymentSessionId = paymentSession?.id;

  const [shouldRedirectToPurchase, setShouldRedirectToPurchase] = useState<boolean>(false);

  const handleSamsungPayClick = useCallback(() => {
    trackSamsungPaymentMethodsSamsungPayClick();

    setShouldRedirectToPurchase(true);
    closeModal();
  }, [trackSamsungPaymentMethodsSamsungPayClick, closeModal]);

  const handleRedeemCreditClick = useCallback(() => {
    if (window === undefined) {
      return;
    }

    trackSamsungPaymentMethodsRedeemCreditClick();

    window.location.href = `/upgrades/redeem?${UrlSearchParams.new({
      ap: product?.productId ?? "",
      pm: "redeemCard",
      // The redeem page keeps this page's session only when it is passed in the URL.
      ...(paymentSessionId ? { paymentSessionId } : {}),
    }).toString()}`;

    closeModal();
  }, [trackSamsungPaymentMethodsRedeemCreditClick, product, paymentSessionId, closeModal]);

  const handleClose = useCallback(() => {
    trackSamsungPaymentMethodsCancel();
    closeModal();
  }, [trackSamsungPaymentMethodsCancel, closeModal]);

  const markRedirectHandled = useCallback(() => {
    setShouldRedirectToPurchase(false);
  }, []);

  return {
    handleClose,
    handleRedeemCreditClick,
    handleSamsungPayClick,
    markRedirectHandled,
    shouldRedirectToPurchase,
  };
}
