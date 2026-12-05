/* eslint-disable no-void */
import { useState, useContext, useCallback, useMemo, Fragment, useEffect } from "react";
import { PaymentIntentResult } from "@stripe/stripe-js";
import {
  Badge,
  Button,
  EducationalTooltip,
  EducationalTooltipBody,
  EducationalTooltipContent,
  EducationalTooltipDescription,
  EducationalTooltipTrigger,
  IconButton,
  ProgressCircle,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogFooter,
  DialogBody,
  Divider,
  Icon,
} from "@rbx/foundation-ui";
import { FullScreenLoading } from "@rbx/payments/components";
import { PriceTag } from "@rbx/payments/priceTag";
import { useFullKeyTranslations, useTranslations } from "@rbx/www-common/i18n";
import { window } from "@rbx/core-lib/browser";
import { useFormatNumber } from "../../hooks/useFormatNumber";
import { isIconVariant } from "../../utils/iconVariants";
import { BuyRobuxPageContext } from "../../contexts/BuyRobuxPageContext";
import { ModalContext } from "../../contexts/ModalContext";
import { convertProviderPayloadMoneyToDecimal, formatAmount } from "../../utils/formatMoney";
import { QuickPaySelectCardDropdown } from "./QuickPaySelectCardDropdown";
import { QuickPayLegalDisclosure } from "../QuickPayLegalDisclosure";
import SubscribeAndSaveQuickPayOffer from "../SubscribeAndSaveQuickPayOffer";
import { QuickPay, QuickPayIframeMessage } from "../../hooks/quickPay/useQuickPay";
import { Money } from "../../types/buyRobuxPageData";
import { TrackingContext } from "../../contexts/TrackingContext";
import { PreparePaymentProviderPayload } from "../../services/paymentsGatewayService";
import { trackCounter } from "../../observability";
import { BlueCheckIcon } from "../BlueCheckIcon";
import "../../stylesheets/quickPay.scss";

export type Complete3DSResult = {
  paymentIntentResult: PaymentIntentResult | undefined;
  error?: Error;
};

function QuickPayModal({
  isBonusItem,
  legalDisclosureTranslationKey,
  paymentProfiles,
  preparePaymentProviderPayload,
  processPaymentForQuickPay,
  process3DSForQuickPay,
  redirectToPurchase,
  selectPaymentProfile,
  selectedPaymentProfile,
  selectedProduct,
  stripe,
  taxTitle,
  subscribedRobuxProductOffers = [],
  isSubscribeAndSaveChecked = false,
  toggleSubscribeAndSave = () => undefined,
}: QuickPay) {
  const {
    bonusItemDisplayName,
    bonusItemId,
    bonusItemImageUrl,
    collectibleBonusItemMetadata,
    buyRobuxPageData,
    getPurchaseUrl,
  } = useContext(BuyRobuxPageContext);
  const {
    quickPay: { closeModal, isOpen: isQuickPayModalOpen },
  } = useContext(ModalContext);
  const { trackQuickPayClose, trackQuickPayUseDifferentPaymentMethod } =
    useContext(TrackingContext);

  const formatNumber = useFormatNumber();
  const translatePremium = useTranslations("Feature.Premium");
  const translateBuyRobux = useTranslations("Feature.BuyRobux");
  const translatePersonalizedBonus = useTranslations("Feature.PersonalizedBonus");
  const translatePayment = useTranslations("Feature.Payment");
  const { translateFullKey } = useFullKeyTranslations();

  const ltbItem = useMemo(() => {
    if (!selectedProduct) return undefined;
    for (const section of buyRobuxPageData.sections) {
      const match = section.limitedTimeBonus?.limitedTimeBonuses.find(item =>
        item.robuxProductIds.includes(selectedProduct.productId),
      );
      if (match) return match.displayableBonus;
    }
    return undefined;
  }, [selectedProduct, buyRobuxPageData.sections]);
  const ltbItemMetadata = ltbItem?.collectibleItemMetadata;

  // An offer has no item to show here. Don't fall back to the personalized bonus,
  // which belongs to a different package.
  const shouldShowPersonalizedBonusItems =
    !ltbItem?.offerMetadata &&
    Boolean(ltbItemMetadata ?? (isBonusItem && bonusItemId) ?? collectibleBonusItemMetadata);

  const subscribeAndSaveOffer = selectedProduct
    ? subscribedRobuxProductOffers.find(offer => offer.productId === selectedProduct.productId)
    : undefined;
  const continueToSubscriptionCheckout = Boolean(
    isSubscribeAndSaveChecked && subscribeAndSaveOffer,
  );
  const displayPriceAmount: Money = selectedProduct?.price.amount ?? { currencyCode: "USD" };

  const [isLoading, setIsLoading] = useState(false);
  const [isTaxTooltipOpen, setIsTaxTooltipOpen] = useState(false);
  const [quickPayError, setQuickPayError] = useState("");

  const handleProcessPayment = useCallback(
    async (providerPayload: PreparePaymentProviderPayload) => {
      setQuickPayError("");
      setIsLoading(true);

      const { error, isLoading: loading } = await processPaymentForQuickPay(providerPayload);
      if (error) {
        setQuickPayError(error);
      }
      setIsLoading(loading);
    },
    [processPaymentForQuickPay],
  );

  const handleClose = useCallback(() => {
    trackQuickPayClose();
    closeModal();
    setQuickPayError("");
  }, [trackQuickPayClose, closeModal]);

  const handleContinueToCheckout = useCallback(() => {
    if (!selectedProduct || window === undefined) {
      return;
    }

    const purchaseUrl = getPurchaseUrl(selectedProduct, false);
    const separator = purchaseUrl.includes("?") ? "&" : "?";
    trackCounter("QuickPaySubscribeAndSaveRedirect");
    window.location.href = `${purchaseUrl}${separator}subscribeAndSave=1`;
  }, [getPurchaseUrl, selectedProduct]);

  const handleUseDifferentPaymentMethodClick = useCallback(() => {
    trackQuickPayUseDifferentPaymentMethod();
    redirectToPurchase();
    closeModal();
  }, [trackQuickPayUseDifferentPaymentMethod, redirectToPurchase, closeModal]);

  const [amountTotal = 0, taxAmountExclusive = 0] = useMemo(() => {
    if (!preparePaymentProviderPayload) {
      return [];
    }

    return [
      convertProviderPayloadMoneyToDecimal(preparePaymentProviderPayload.amountTotal),
      convertProviderPayloadMoneyToDecimal(preparePaymentProviderPayload.taxAmountExclusive),
    ];
  }, [preparePaymentProviderPayload]);

  const eventListener3DS = useCallback(
    (event: MessageEvent<QuickPayIframeMessage>) => {
      const eventListener = async (ev: MessageEvent<QuickPayIframeMessage>) => {
        const err = await process3DSForQuickPay(ev);
        if (err) {
          setQuickPayError(err);
        }
      };

      void eventListener(event);
    },
    [process3DSForQuickPay],
  );

  const loadingAnimation = useMemo(
    () => (
      <div className="flex-container Placeholder Placeholder--animating">
        <span className="Text Text-color--gray400 Text-fontSize--14 Text--tabularNumbers" />
        {/* TODO: replace with price tag */}
        {/* eslint-disable-next-line react/jsx-no-literals */}
        <span>$0.00</span>
      </div>
    ),
    [],
  );

  useEffect(() => {
    window?.addEventListener("message", eventListener3DS);

    return () => {
      window?.removeEventListener("message", eventListener3DS);
    };
  }, [eventListener3DS]);

  if (!stripe || !selectedProduct || !selectedPaymentProfile) {
    return null;
  }

  const fallbackBonusRobuxTagLabel = translatePremium("Label.PlusAmountMoreLower", {
    amount: formatNumber(Number(selectedProduct.bonusRobuxAmount)),
  });

  return (
    <Dialog
      open={isQuickPayModalOpen}
      onOpenChange={open => {
        if (!open) {
          handleClose();
        }
      }}
      size="Large"
      hasCloseAffordance
      closeLabel={translatePremium("Button.OneClickPay.Cancel")}
      isModal
    >
      <DialogContent>
        <DialogBody>
          <DialogTitle className="text-heading-medium content-emphasis">
            <div>{translatePremium("Message.OneClickPay.Title")}</div>
          </DialogTitle>
          <Divider className="margin-y-small" />
          <div className="product">
            <div className="icon-wrapper">
              <Icon
                name="icon-filled-robux"
                size="XXLarge"
                style={{ height: 60, width: 60, color: "var(--color-content-emphasis)" }}
              />
              <div className="product-detail">
                <div className="product-name">
                  {translateBuyRobux("Label.RobuxQuantity", {
                    quantity: formatNumber(Number(selectedProduct.robuxAmount)),
                  })}
                </div>
                <PriceTag
                  tagClassName="product-price"
                  amount={Number(formatAmount(displayPriceAmount))}
                  currencyCode={displayPriceAmount.currencyCode}
                />
              </div>
              {selectedProduct.bonusRobuxAmount &&
                selectedProduct.bonusRobuxTagIcon &&
                isIconVariant(selectedProduct.bonusRobuxTagIcon) && (
                  <div className="margin-top-[14px] margin-left-[6px] self-start">
                    <Badge
                      variant="Contrast"
                      icon={selectedProduct.bonusRobuxTagIcon}
                      label={
                        selectedProduct.bonusRobuxTagTranslationKey
                          ? translateFullKey(
                              selectedProduct.bonusRobuxTagTranslationKey,
                              {
                                amount: formatNumber(Number(selectedProduct.bonusRobuxAmount)),
                              },
                              fallbackBonusRobuxTagLabel,
                            )
                          : fallbackBonusRobuxTagLabel
                      }
                      className="text-overflow"
                      size="XSmall"
                    />
                  </div>
                )}
            </div>
            {shouldShowPersonalizedBonusItems && (
              <Fragment>
                <Icon name="icon-filled-plus-large" size="XXLarge" />
                <div className="bonus-item-card-small">
                  {ltbItemMetadata ? (
                    <img
                      src={ltbItemMetadata.image2dUrl}
                      alt="bonus item"
                      className="height-[60px] width-auto max-width-full object-contain shrink-0"
                    />
                  ) : bonusItemImageUrl ? (
                    <div className="icon-upsell-item-small-preview thumbnail-2d-container">
                      <img
                        src={bonusItemImageUrl}
                        alt="bonus item"
                        className="width-full height-full"
                      />
                    </div>
                  ) : collectibleBonusItemMetadata ? (
                    <img
                      src={collectibleBonusItemMetadata.image2dUrl}
                      alt="bonus item"
                      className="width-[60px] height-[60px]"
                    />
                  ) : null}
                  <div className="description-container">
                    <div className="description-title">
                      {ltbItemMetadata
                        ? translateFullKey(ltbItemMetadata.translationKey, undefined, "Bonus Item")
                        : (bonusItemDisplayName ??
                          translateFullKey(
                            collectibleBonusItemMetadata?.translationKey ?? "",
                            undefined,
                            "Bonus Item",
                          ))}
                    </div>
                    <div className="description-subtitle">
                      {ltbItemMetadata?.creatorDisplayName ? (
                        <div className="flex flex-row gap-xsmall self-stretch items-center justify-start margin-top-[8px]">
                          <div className="text-label-small medium:text-label-medium content-default">
                            {ltbItemMetadata.creatorDisplayName}
                          </div>
                          {ltbItemMetadata.creatorIsVerified && <BlueCheckIcon size={12} />}
                        </div>
                      ) : bonusItemImageUrl ? (
                        translatePremium("Message.OneClickPay.BonusVirtualItem")
                      ) : collectibleBonusItemMetadata ? (
                        <div className="flex flex-row gap-xsmall self-stretch items-center justify-start margin-top-[8px]">
                          <div className="text-label-small medium:text-label-medium content-default">
                            {translatePersonalizedBonus("Label.ByRoblox")}
                          </div>
                          <BlueCheckIcon size={12} />
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Fragment>
            )}
          </div>
          {subscribeAndSaveOffer && (
            <SubscribeAndSaveQuickPayOffer
              isChecked={isSubscribeAndSaveChecked}
              onToggle={toggleSubscribeAndSave}
              offer={subscribeAndSaveOffer}
            />
          )}

          <div className="price-info space-between-container">
            <div className="subtotal">{translatePremium("Message.OneClickPay.Subtotal")}</div>
            <PriceTag
              tagClassName="subtotal-price"
              amount={Number(formatAmount(displayPriceAmount))}
              currencyCode={displayPriceAmount.currencyCode}
            />
          </div>
          <div className="tax-info space-between-container">
            <div className="tax">
              {preparePaymentProviderPayload ? (
                <Fragment>
                  <span className="tax-text">{taxTitle}</span>
                  <EducationalTooltip open={isTaxTooltipOpen} onOpenChange={setIsTaxTooltipOpen}>
                    <EducationalTooltipTrigger asChild>
                      <IconButton
                        icon="icon-regular-circle-question"
                        size="XSmall"
                        variant="Utility"
                        ariaLabel={translatePremium("Message.OneClickPay.TaxTooltip")}
                      />
                    </EducationalTooltipTrigger>
                    <EducationalTooltipContent
                      position="right-center"
                      hasCloseAffordance
                      closeLabel={translatePremium("Action.Close")}
                    >
                      <EducationalTooltipBody>
                        <EducationalTooltipDescription>
                          {translatePremium("Message.OneClickPay.TaxTooltip")}
                        </EducationalTooltipDescription>
                      </EducationalTooltipBody>
                    </EducationalTooltipContent>
                  </EducationalTooltip>
                </Fragment>
              ) : (
                loadingAnimation
              )}
            </div>
            {preparePaymentProviderPayload ? (
              <PriceTag
                tagClassName="tax-price"
                amount={taxAmountExclusive}
                currencyCode={displayPriceAmount.currencyCode}
              />
            ) : (
              loadingAnimation
            )}
          </div>
          <Divider style={{ margin: "8px 0" }} />
          <div className="space-between-container">
            <div className="total-due">{translatePremium("Message.OneClickPay.TotalDue")}</div>
            {preparePaymentProviderPayload ? (
              <PriceTag
                tagClassName="total-due-price"
                amount={amountTotal}
                currencyCode={displayPriceAmount.currencyCode}
              />
            ) : (
              loadingAnimation
            )}
          </div>
          <div className="payment-method-info flex flex-col gap-small">
            <span>{translatePremium("Message.OneClickPay.AmountChargedTo")}</span>
            <QuickPaySelectCardDropdown
              error={quickPayError}
              onSelectPaymentProfile={selectPaymentProfile}
              paymentProfiles={paymentProfiles}
              selectedPaymentProfile={selectedPaymentProfile}
            />
          </div>
          <div className="use-a-different-payment-method">
            {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
            <div role="button" tabIndex={0} onClick={handleUseDifferentPaymentMethodClick}>
              {translatePremium("Message.OneClickPay.RedirectToOldFlow")}
            </div>
          </div>
          <Divider style={{ margin: "8px 0" }} />
          <div className="margin-top-small">
            <QuickPayLegalDisclosure translationKey={legalDisclosureTranslationKey} />
          </div>
        </DialogBody>
        <DialogFooter>
          <div className="loading text-align-x-center">
            {isLoading && (
              <ProgressCircle
                variant="Indeterminate"
                ariaLabel={translateBuyRobux("Label.Loading")}
              />
            )}
          </div>
          {!isLoading && (
            <div className="flex flex-row gap-small justify-center">
              <Button
                isDisabled={!continueToSubscriptionCheckout && !preparePaymentProviderPayload}
                variant="Emphasis"
                className="min-width-[90px]"
                size="Medium"
                onClick={() => {
                  if (continueToSubscriptionCheckout) {
                    handleContinueToCheckout();
                    return;
                  }
                  if (preparePaymentProviderPayload) {
                    void handleProcessPayment(preparePaymentProviderPayload);
                  }
                }}
              >
                {continueToSubscriptionCheckout
                  ? translatePayment("Action.Continue")
                  : translatePremium("Button.OneClickPay.PayNow")}
              </Button>
              <Button
                variant="Standard"
                onClick={handleClose}
                className="min-width-[90px]"
                size="Medium"
              >
                {translatePremium("Button.OneClickPay.Cancel")}
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export const QuickPayModalWithLoading = (props: QuickPay) => {
  const translateBuyRobux = useTranslations("Feature.BuyRobux");

  return (
    <div>
      {props.isQuickPayLoading && (
        <FullScreenLoading ariaLabel={translateBuyRobux("Label.Loading")} />
      )}
      <QuickPayModal {...props} />
    </div>
  );
};
