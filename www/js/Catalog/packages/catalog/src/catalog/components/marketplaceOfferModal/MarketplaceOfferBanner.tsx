import React, { useRef } from "react";
import classNames from "classnames";
import { Icon } from "@rbx/foundation-ui";
import { formatOfferExpirationDate } from "@rbx/marketplace-common/offer-expiration";
import EmbeddableText from "../EmbeddableText";
import OfferExpirationBadge from "../../../shoppingCart/components/OfferExpirationBadge";
import useFitTextToViewport from "../../hooks/useFitTextToViewport";
import { marketplaceOfferIconToFilledFoundationName } from "../../utils/marketplaceOfferIcon";
import { useMarketplaceOfferContext } from "./MarketplaceOfferContext";

type MarketplaceOfferBannerProps = {
  className?: string;
  /**
   * Show the "Ends …" clock pill. Off for the phone heading banner, where the pill
   * can't fit beside the Buy Robux button.
   */
  showExpiration?: boolean;
};

const MarketplaceOfferBanner = ({
  className,
  showExpiration = true,
}: MarketplaceOfferBannerProps): JSX.Element | null => {
  const { offer, showOfferBanner, dismissOfferBanner, openOfferModal } =
    useMarketplaceOfferContext();
  const bannerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  const text = offer?.localizedText?.trim();
  const expirationTimeUtc = showExpiration
    ? offer?.expirationTimeInUTC?.trim() || undefined
    : undefined;
  const hasExpirationBadge = !!formatOfferExpirationDate(expirationTimeUtc);
  const isRendered = !!offer && showOfferBanner && !!text;

  // The pill widens the banner, and the catalog search row doesn't shrink, so give
  // the text only the room the pill doesn't take from the row. The text ellipsizes;
  // the modal shows it in full.
  const fittedText = useFitTextToViewport(
    bannerRef,
    textRef,
    pillRef,
    isRendered && hasExpirationBadge ? text : undefined,
  );

  if (!isRendered) {
    return null;
  }

  const iconName = marketplaceOfferIconToFilledFoundationName(offer.icon);

  const handleDismiss = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Don't let the dismiss click bubble up and re-open the modal.
    event.stopPropagation();
    dismissOfferBanner();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openOfferModal();
    }
  };

  return (
    <div
      ref={bannerRef}
      className={classNames("marketplace-offer-banner", className)}
      role="button"
      tabIndex={0}
      onClick={openOfferModal}
      onKeyDown={handleKeyDown}
    >
      {iconName && <Icon name={iconName} size="Medium" className="marketplace-offer-banner-icon" />}
      <span
        ref={textRef}
        className={classNames("marketplace-offer-banner-text", {
          // Until measured, keep the banner as wide as it is without the pill.
          "max-width-[180px]": hasExpirationBadge && fittedText === undefined,
        })}
        style={
          hasExpirationBadge && fittedText?.textMaxWidth !== undefined
            ? { maxWidth: fittedText.textMaxWidth }
            : undefined
        }
      >
        <EmbeddableText text={text} />
      </span>
      {hasExpirationBadge && (
        <span
          ref={pillRef}
          className="marketplace-offer-banner-expiration inline-flex shrink-0"
          // Short copy where the pill would push the row further off-screen: hide it
          // here; the modal still shows it.
          style={fittedText?.addedFits === false ? { display: "none" } : undefined}
        >
          <OfferExpirationBadge expirationTimeUtc={expirationTimeUtc} />
        </span>
      )}
      <button
        type="button"
        className="marketplace-offer-banner-dismiss"
        aria-label="Dismiss"
        onClick={handleDismiss}
      >
        <Icon name="icon-regular-x" size="Medium" />
      </button>
    </div>
  );
};

export default MarketplaceOfferBanner;
