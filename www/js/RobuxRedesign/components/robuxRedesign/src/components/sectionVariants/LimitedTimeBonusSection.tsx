import { Fragment, useCallback, useContext, useEffect, useMemo } from "react";
import classNames from "classnames";
import { useFullKeyTranslations, useLocale } from "@rbx/www-common/i18n";
import { Button, Icon, Media } from "@rbx/foundation-ui";
import { PriceTag } from "@rbx/payments/priceTag";
import {
  LimitedTimeBonusItem,
  LimitedTimeBonusOfferMetadata,
  Product,
  SectionBase,
  SectionLimitedTimeBonus,
} from "../../types/buyRobuxPageData";
import { BaseSectionProps, Section, SectionHeader, SectionSubHeader } from "../sections/Section";
import { RobuxAmount } from "../sections/RobuxAmount";
import { PurchaseContext, BuyRobuxPageSectionType } from "../../contexts/PurchaseContext";
import { BuyRobuxPageContext } from "../../contexts/BuyRobuxPageContext";
import { formatAmount } from "../../utils/formatMoney";
import { trackCounter, trackError } from "../../observability";
import { useFormatNumber } from "../../hooks/useFormatNumber";
import {
  getSectionTrackingProps,
  getRobuxProductTrackingProps,
} from "../../hooks/useScrollTracking";
import { BlueCheckIcon } from "../BlueCheckIcon";
import { ExpirationBadge } from "../ExpirationBadge";
import { resolveLimitedTimeBonusDaysLeft } from "../../utils/resolveLimitedTimeBonusDaysLeft";
import { PersonalizedRecommendationsMenu } from "../PersonalizedRecommendationsMenu";
import {
  earlyClickRedirectHref,
  isEarlyClickRedirectSection,
  robuxProductEarlyClickKey,
  useEarlyClickRedirectRow,
} from "../../modules/earlyClick";

type LimitedTimeBonusSectionProps = BaseSectionProps & {
  sectionBase: SectionBase;
  limitedTimeBonus: SectionLimitedTimeBonus;
};

type BonusItemCardProps = {
  item: LimitedTimeBonusItem;
  products: Product[];
  totalCards: number;
  redirectUrl?: string;
  showPersonalizedRecommendationsMenu?: boolean;
  onPurchaseClick: (
    product: Product,
    event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
  ) => void;
};

// TODO: Make @rbx/foundation-ui Button Next.js SSR compatible so `size` can follow the
// viewport and this override can go away. `size="Small"` is the base; from `small` (361px)
// these classes match Medium, including the icon Button renders inside itself.
const mediumFromSmallClassName =
  "small:height-1000 small:padding-x-medium small:text-label-medium small:[&_.icon]:size-[var(--icon-size-medium)] small:[&>span]:gap-small";

function RobuxTile({
  product,
  redirectUrl,
  cardKey,
  onPurchaseClick,
}: {
  product: Product;
  redirectUrl?: string;
  /** Keeps the same package on two bonus cards from sharing one held tap. */
  cardKey: string;
  onPurchaseClick: BonusItemCardProps["onPurchaseClick"];
}) {
  // `redirectUrl` is "" while a redirect section waits for its auth ticket and undefined for a
  // non-redirect section.
  const isRedirectRow = redirectUrl !== undefined;
  const hasRedirectUrl = Boolean(redirectUrl);
  const { rowProps: earlyClickRowProps, linkProps } = useEarlyClickRedirectRow(
    robuxProductEarlyClickKey(product.productId, `limitedTimeBonus:${cardKey}`),
    { isRedirect: isRedirectRow, hasUrl: hasRedirectUrl },
  );

  const redirectProps = isRedirectRow
    ? {
        as: "a" as const,
        href: earlyClickRedirectHref(`${redirectUrl}&ap=${product.productId}`, hasRedirectUrl),
        rel: "noreferrer",
        role: "button" as const,
        target: "_blank",
      }
    : {};

  return (
    <div
      className="self-stretch flex flex-row justify-between items-center gap-small"
      {...getRobuxProductTrackingProps(product.productId)}
      {...earlyClickRowProps}
    >
      <div className="min-width-0 flex-1">
        <RobuxAmount
          amount={product.robuxAmount}
          nonPromotionalAmount={product.nonPromotionalPlatformRobuxAmount}
          bonusRobuxAmount={product.bonusRobuxAmount}
          bonusRobuxTagIcon={product.bonusRobuxTagIcon}
          bonusRobuxTagTranslationKey={product.bonusRobuxTagTranslationKey}
          inlineBadgeIcon={product.inlineBadgeIcon}
          inlineBadgeTranslationKey={product.inlineBadgeTranslationKey}
        />
      </div>
      <Button
        variant={product.isCallToAction ? "Emphasis" : "Standard"}
        size="Small"
        className={classNames(
          "min-width-[90px] small:min-width-[120px] medium:min-width-[200px] text-label-medium shrink-0",
          mediumFromSmallClassName,
        )}
        onClick={(event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
          onPurchaseClick(product, event);
        }}
        {...redirectProps}
        {...linkProps}
        icon={redirectUrl ? "icon-regular-arrow-up-right-from-square" : undefined}
      >
        <PriceTag
          tagClassName="robux-price-tag"
          currencyCode={product.price.amount.currencyCode}
          amount={Number(formatAmount(product.price.amount))}
        />
      </Button>
    </div>
  );
}

function OfferBanner({ offer }: { offer: LimitedTimeBonusOfferMetadata }) {
  const { translateFullKey } = useFullKeyTranslations();
  const locale = useLocale();
  const formatNumber = useFormatNumber();
  const { discountPercentage, effectiveExpirationSeconds } = offer;
  const maxDiscountRobux = Number(offer.maxDiscountRobux ?? 0);
  const formattedMaxDiscountRobux = formatNumber(maxDiscountRobux);
  const seconds = Number(effectiveExpirationSeconds);
  const hasDuration = Number.isSafeInteger(seconds) && seconds > 0;
  const isLifetimeInvalid = effectiveExpirationSeconds !== undefined && !hasDuration;

  useEffect(() => {
    if (isLifetimeInvalid) {
      trackError("OfferRedemptionWindowInvalidLifetime", null);
    }
  }, [isLifetimeInvalid]);

  let expirationText = "";
  if (hasDuration) {
    const secondsPerDay = 86_400;
    if (seconds < secondsPerDay) {
      expirationText = translateFullKey(
        "Feature.BuyRobux.Label.OfferRedemptionWindowLessThanADay",
        undefined,
        "You'll have less than a day to use this offer.",
      );
    } else {
      const durationDays = Math.ceil(seconds / secondsPerDay);
      const duration = new Intl.NumberFormat(locale, {
        style: "unit",
        unit: "day",
        unitDisplay: "long",
      }).format(durationDays);
      expirationText = translateFullKey(
        "Feature.BuyRobux.Label.OfferRedemptionWindowUpToDays",
        { durationDays },
        `You'll have up to ${duration} to use this offer.`,
      );
    }
  }

  return (
    <div className="flex flex-row items-center gap-medium min-width-0">
      <span className="bg-shift-200 radius-circle size-1200 flex items-center justify-center shrink-0">
        <Icon name="icon-regular-shirt" size="Large" />
      </span>
      <div className="flex flex-col gap-xsmall min-width-0">
        <span className="text-title-large content-emphasis">
          {translateFullKey(
            "Feature.BuyRobux.Label.OfferDiscountTitle",
            { discountPercentage },
            `Get ${discountPercentage}% off 1 item`,
          )}
        </span>
        <span className="text-body-medium content-default">
          {maxDiscountRobux > 0
            ? translateFullKey(
                "Feature.BuyRobux.Label.OfferDiscountDescription",
                { maxDiscountRobux: formattedMaxDiscountRobux },
                `Save up to ${formattedMaxDiscountRobux} Robux on any item.`,
              )
            : translateFullKey(
                "Feature.BuyRobux.Label.OfferDiscountDescriptionWithoutCap",
                { discountPercentage },
                `Save on any item.`,
              )}
          {expirationText && <Fragment> {expirationText}</Fragment>}
        </span>
      </div>
    </div>
  );
}

function BonusItemCard({
  item,
  products,
  totalCards,
  redirectUrl,
  showPersonalizedRecommendationsMenu,
  onPurchaseClick,
}: BonusItemCardProps) {
  const { translateFullKey } = useFullKeyTranslations();
  const metadata = item.displayableBonus.collectibleItemMetadata;
  const offer = item.displayableBonus.offerMetadata;

  const bannerHeightClass =
    totalCards > 1 ? "min-height-[120px]" : "min-height-[186px] medium:min-height-[204px]";

  const itemName = metadata
    ? translateFullKey(metadata.translationKey, undefined, "Bonus Item")
    : (item.displayableBonus.gamePassMetadata?.gamePassDisplayName ?? "");

  const bodyLayoutClass = offer
    ? "flex-row items-center"
    : totalCards === 1
      ? "flex-col items-center justify-end"
      : "flex-row items-center";
  const resolvedBannerHeightClass = offer ? "" : bannerHeightClass;

  return (
    <div className="self-stretch radius-large flex flex-col" style={{ overflow: "hidden" }}>
      <div className={`relative bg-shift-200 ${resolvedBannerHeightClass}`}>
        {metadata?.backgroundImage2dUrl && (
          <Media
            aspectRatio="16:9"
            src={metadata.backgroundImage2dUrl}
            alt=""
            containerClassName="absolute inset-0 width-full height-full"
            className="width-full height-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-[rgba(0,0,0,0.4)]" />
        <div
          data-testid="ltb-banner-content"
          className={classNames("relative z-10 flex", bodyLayoutClass, {
            "padding-large": offer,
            "padding-xlarge height-full": !offer,
            "gap-medium": totalCards === 1 || offer,
            "gap-xlarge": totalCards !== 1 && !offer,
          })}
        >
          {offer ? (
            <OfferBanner offer={offer} />
          ) : (
            <Fragment>
              {metadata?.image2dUrl && (
                <img
                  src={metadata.image2dUrl}
                  alt={itemName}
                  className={classNames("radius-medium object-contain shrink-0", {
                    "height-[150px] width-auto max-width-full": totalCards === 1,
                    "height-[75px] width-auto max-width-full": totalCards !== 1,
                  })}
                />
              )}
              <div
                className={classNames("flex flex-col gap-xsmall medium:gap-small", {
                  "self-start": totalCards === 1,
                })}
              >
                <span className="text-title-large medium:text-heading-medium content-emphasis">
                  {itemName}
                </span>
                {metadata?.creatorDisplayName && (
                  <span className="text-body-medium content-emphasis flex items-center gap-xsmall">
                    {metadata.creatorDisplayName}
                    {metadata.creatorIsVerified && <BlueCheckIcon size={16} />}
                  </span>
                )}
              </div>
            </Fragment>
          )}
        </div>
        {showPersonalizedRecommendationsMenu && (
          <div className="absolute z-20" style={{ top: "16px", insetInlineEnd: "16px" }}>
            <PersonalizedRecommendationsMenu
              surfaceKey="Web_BuyRobux_BonusItem"
              {...(offer ? { icon: "icon-regular-three-dots-vertical" as const } : {})}
            />
          </div>
        )}
      </div>

      <div
        className="self-stretch flex flex-col gap-xlarge padding-medium medium:padding-xlarge bg-shift-400"
        data-testid="ltb-robux-packages"
      >
        {products.map(product => (
          <RobuxTile
            key={product.productId}
            product={product}
            redirectUrl={redirectUrl}
            cardKey={item.robuxProductIds.join("-")}
            onPurchaseClick={onPurchaseClick}
          />
        ))}
      </div>
    </div>
  );
}

export function LimitedTimeBonusSection({
  isPrimary: _isPrimary,
  sectionBase,
  limitedTimeBonus,
}: LimitedTimeBonusSectionProps) {
  const { purchaseProduct } = useContext(PurchaseContext);
  const { redirect } = useContext(BuyRobuxPageContext);
  const { translateFullKey } = useFullKeyTranslations();

  const cards = useMemo(() => {
    const products = sectionBase.products ?? [];
    return limitedTimeBonus.limitedTimeBonuses.reduce<
      { item: LimitedTimeBonusItem; products: Product[] }[]
    >((acc, item) => {
      const { collectibleItemMetadata, gamePassMetadata, offerMetadata } = item.displayableBonus;
      if (!collectibleItemMetadata && !gamePassMetadata && !offerMetadata) {
        trackCounter("BonusItemMissingMetadata", { productType: "LimitedTimeBonus" });
        return acc;
      }
      const matchedProducts = products.filter(p =>
        item.robuxProductIds.some(id => id === p.productId),
      );
      if (matchedProducts.length > 0) {
        acc.push({ item, products: matchedProducts });
      }
      return acc;
    }, []);
  }, [limitedTimeBonus.limitedTimeBonuses, sectionBase.products]);

  const isRedirectSection = isEarlyClickRedirectSection(limitedTimeBonus.isRedirect, redirect);
  const handlePurchaseClick = useCallback(
    (product: Product, event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
      purchaseProduct({
        product,
        event,
        isRedirect: isRedirectSection,
        isSubscription: false,
        isBonus: true,
        sectionType: BuyRobuxPageSectionType.LimitedTimeBonus,
      });
    },
    [purchaseProduct, isRedirectSection],
  );

  if (cards.length === 0) {
    return null;
  }

  const daysLeftResult = resolveLimitedTimeBonusDaysLeft(limitedTimeBonus.expirationTimestampMs);
  const hasOfferCards = cards.some(({ item }) => Boolean(item.displayableBonus.offerMetadata));

  return (
    <Section {...getSectionTrackingProps(sectionBase)}>
      <div
        className="self-stretch flex flex-row items-center justify-between gap-medium"
        data-testid="ltb-section-header-row"
      >
        <SectionHeader className="self-auto min-width-0 flex-1 medium:self-stretch medium:flex-none">
          {translateFullKey(
            hasOfferCards
              ? "Feature.BuyRobux.Heading.ExclusiveOfferForYou"
              : sectionBase.sectionHeaderTranslationKey,
            undefined,
            hasOfferCards ? "Exclusive offer for you" : "Limited-time avatar items",
          )}
        </SectionHeader>
        {daysLeftResult.success && <ExpirationBadge daysLeft={daysLeftResult.value} />}
      </div>
      {limitedTimeBonus.bodyTranslationKey && (
        <SectionSubHeader>{translateFullKey(limitedTimeBonus.bodyTranslationKey)}</SectionSubHeader>
      )}
      <div className="self-stretch flex flex-col gap-xlarge medium:gap-xxlarge">
        {cards.map(({ item, products }) => (
          <BonusItemCard
            key={item.robuxProductIds.join("-")}
            item={item}
            products={products}
            totalCards={cards.length}
            redirectUrl={isRedirectSection ? redirect?.url : undefined}
            showPersonalizedRecommendationsMenu={sectionBase.showPersonalizedRecommendationsMenu}
            onPurchaseClick={handlePurchaseClick}
          />
        ))}
      </div>
    </Section>
  );
}
