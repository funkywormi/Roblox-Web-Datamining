import { useContext } from "react";
import { FullScreenLoading } from "@rbx/payments/components";
import { useTranslations } from "@rbx/www-common/i18n";
import { PurchaseSpinnerContext } from "../contexts/PurchaseSpinnerContext";

/** The full-screen spinner while a purchase is in progress. */
export function PurchaseSpinnerOverlay({ isQuickPayLoading }: { isQuickPayLoading: boolean }) {
  const { isVisible } = useContext(PurchaseSpinnerContext);
  const translateBuyRobux = useTranslations("Feature.BuyRobux");

  // Quick pay draws the same spinner while it prepares, so only one is shown.
  if (!isVisible || isQuickPayLoading) {
    return null;
  }
  return <FullScreenLoading ariaLabel={translateBuyRobux("Label.Loading")} />;
}
