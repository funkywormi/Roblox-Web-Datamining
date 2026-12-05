import { ReactNode } from "react";
import { ModalContainer } from "./ModalContainer";
import { PurchaseContainer } from "./PurchaseContainer";
import { PurchaseSpinnerOverlay } from "../components/PurchaseSpinnerOverlay";
import { PurchaseSpinnerContext } from "../contexts/PurchaseSpinnerContext";
import { useQuickPay } from "../hooks/quickPay/useQuickPay";
import { useModals } from "../hooks/useModals";
import { usePurchaseSpinner } from "../hooks/purchase/usePurchaseSpinner";
import { useSamsungPaymentMethods } from "../hooks/samsungPaymentMethods/useSamsungPaymentMethods";
import { isNextJs } from "../utils/isNextJs";

function Purchasing({ children }: { children: ReactNode }) {
  const modals = useModals();
  const quickPay = useQuickPay(modals);
  const samsungPaymentMethods = useSamsungPaymentMethods(modals);

  return (
    <ModalContainer
      modals={modals}
      quickPay={quickPay}
      samsungPaymentMethods={samsungPaymentMethods}
    >
      <PurchaseContainer quickPay={quickPay} samsungPaymentMethods={samsungPaymentMethods}>
        {children}
      </PurchaseContainer>
      <PurchaseSpinnerOverlay isQuickPayLoading={quickPay.isQuickPayLoading} />
    </ModalContainer>
  );
}

// The spinner wraps the purchase hooks so each of them can start and end it. Only the Next.js page
// shows it. The .NET page keeps its behavior, with no spinner and no blocked taps, but measures the
// same attempts as a baseline.
export function PurchasingContainer({ children }: { children: ReactNode }) {
  return (
    <PurchaseSpinnerContext.Provider value={usePurchaseSpinner({ showsSpinner: isNextJs() })}>
      <Purchasing>{children}</Purchasing>
    </PurchaseSpinnerContext.Provider>
  );
}
