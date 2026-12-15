import { getAbsoluteUrl } from "@rbx/core-scripts/endpoints";
import { formatSeoName } from "@rbx/core-scripts/format/string";
import { useTranslation } from "@rbx/core-scripts/react";
import { Badge, Button, Icon, IconButton, Media, Tile } from "@rbx/foundation-ui";
import { useFormatter } from "@rbx/www-common/i18n";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import LoadingView from "./LoadingView";
import plusDaysHero from "../images/plusDaysHero.jpg";
import {
  DROP_GAP_PX,
  dropIndexFromScroll,
  dropLayout,
  dropScrollLeft,
  initialDropIndex,
  pagedDropIndex,
} from "../plusDays/carouselScroll";
import { formatCountdown } from "../plusDays/countdown";
import { plusDaysCopy } from "../plusDays/placeholderDrops";
import { useNowMs } from "../plusDays/useNowMs";
import { usePlusDaysCampaign } from "../plusDays/usePlusDaysCampaign";
import { Event } from "../utils/eventsCounter";
import { navigateToPlusDaysTab, PLUS_DAYS_TAB_DEEP_LINK } from "../utils/plusDaysEasterEgg";
import { publishMetric } from "../utils/publishMetric";

import type { PlusDaysDrop } from "../plusDays/placeholderDrops";
import type { FC, MouseEvent } from "react";

/** Catalog or bundle page for a revealed drop. Coming soon drops have no public item. */
const dropItemHref = (drop: PlusDaysDrop): string | undefined => {
  if (drop.isComingSoon || !/^\d+$/.test(drop.id)) {
    return undefined;
  }
  const seoName = formatSeoName(drop.name);
  const slug = seoName ? `/${seoName}` : "";
  const root = drop.itemType === "Bundle" ? "bundles" : "catalog";
  return getAbsoluteUrl(`/${root}/${drop.id}${slug}`);
};

const openCampaign = (event: MouseEvent<HTMLElement>) => {
  event.preventDefault();
  navigateToPlusDaysTab().catch(() => undefined);
};

// Often enough that "Ends in 2hrs" never lags a visible hour.
const COUNTDOWN_TICK_MS = 30 * 1000;

const rowIsRtl = (row: HTMLElement) => row.closest("[dir]")?.getAttribute("dir") === "rtl";

const PlusDaysDropMetadata: FC<{ drop: PlusDaysDrop; detail?: string }> = ({ drop, detail }) => {
  const format = useFormatter();
  if (drop.price == null) {
    return detail ? <span>{detail}</span> : null;
  }
  return (
    <span className="gap-x-xsmall gap-y-none flex flex-row flex-wrap items-center">
      <span className="gap-xsmall flex flex-row items-center">
        <Icon name="icon-regular-robux" size="Small" />
        {format.number(drop.price)}
      </span>
      {drop.compareAtPrice != null ? (
        <span className="content-muted text-body-small gap-xxsmall flex flex-row items-center line-through">
          <Icon name="icon-regular-robux" size="XSmall" />
          {format.number(drop.compareAtPrice)}
        </span>
      ) : null}
    </span>
  );
};

const PlusDaysDropTile: FC<{
  drop: PlusDaysDrop;
  isCompact: boolean;
  nowMs: number;
  tileWidth: number;
}> = ({ drop, isCompact, nowMs, tileWidth }) => {
  const { translate } = useTranslation();
  const title = drop.isComingSoon
    ? (drop.revealTitle ??
      translate("Label.PlusDaysComingSoon", undefined, plusDaysCopy.comingSoon))
    : drop.name;
  const countdownLabel = formatCountdown(drop.countdown, nowMs);
  const badgeLabel =
    drop.endsInLabel ?? (drop.isComingSoon || drop.isSpawnEffect ? undefined : countdownLabel);
  const detail = drop.detail ?? (drop.isComingSoon ? countdownLabel : undefined);
  const itemHref = dropItemHref(drop);

  return (
    <a
      aria-label={title}
      className="content-default flex shrink-0 flex-col [scroll-snap-align:start] [text-decoration:none] hover:[text-decoration:none] [&>*]:grow [&_div:has(>.foundation-web-badge)]:[min-width:0]"
      href={itemHref ?? PLUS_DAYS_TAB_DEEP_LINK}
      style={{ width: tileWidth }}
      onClick={itemHref ? undefined : openCampaign}
    >
      <Tile
        isContained={false}
        label={
          badgeLabel ? (
            <Badge
              className="max-width-[calc(100%+8px)]"
              label={badgeLabel}
              shape="Pill"
              size={isCompact ? "XSmall" : "Small"}
              title={badgeLabel}
              variant="Contrast"
            />
          ) : undefined
        }
        media={
          <Media
            alt=""
            aspectRatio="1:1"
            className="bg-shift-200 [object-fit:contain]"
            src={drop.imageUrl}
          />
        }
        metadata={<PlusDaysDropMetadata detail={detail} drop={drop} />}
        title={title}
      />
    </a>
  );
};

const PlusDaysDropCarousel: FC<{
  drops: PlusDaysDrop[];
  dropsHeading?: string;
  nowMs: number;
}> = ({ drops, dropsHeading, nowMs }) => {
  const { translate } = useTranslation();
  const rowRef = useRef<HTMLDivElement>(null);
  // Until the user scrolls, a resize keeps the first current drop at the start of the row.
  const userScrolledRef = useRef(false);
  // The tile at the start edge, kept so a resize that changes the tile width does not lose it.
  const startIndexRef = useRef(0);
  const alignedDropsRef = useRef<PlusDaysDrop[] | null>(null);
  const [rowWidth, setRowWidth] = useState(0);
  const [isRtl, setIsRtl] = useState(false);
  const [canScroll, setCanScroll] = useState({ back: false, forward: false });
  const { columns, isCompact, tileWidth } = dropLayout(rowWidth, drops.length);
  const stride = tileWidth + DROP_GAP_PX;

  const updateArrows = useCallback(() => {
    const row = rowRef.current;
    if (!row) {
      return;
    }
    const scrolled = Math.abs(row.scrollLeft);
    const next = {
      back: scrolled > 0,
      forward: scrolled + row.clientWidth < row.scrollWidth - 1,
    };
    setIsRtl(rowIsRtl(row));
    // Scrolling fires this constantly, and an unchanged state should not render.
    setCanScroll(previous =>
      previous.back === next.back && previous.forward === next.forward ? previous : next,
    );
  }, []);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) {
      return undefined;
    }
    const measure = () => {
      setRowWidth(row.clientWidth);
    };
    measure();
    const Observer = globalThis.ResizeObserver;
    if (typeof Observer !== "function") {
      return undefined;
    }
    const observer = new Observer(measure);
    observer.observe(row);
    return () => {
      observer.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row || rowWidth <= 0) {
      return;
    }
    if (alignedDropsRef.current !== drops) {
      alignedDropsRef.current = drops;
      userScrolledRef.current = false;
    }
    const index = userScrolledRef.current
      ? Math.min(Math.max(0, drops.length - columns), startIndexRef.current)
      : initialDropIndex(drops, columns);
    startIndexRef.current = index;
    row.scrollLeft = dropScrollLeft(index, stride, rowIsRtl(row));
    updateArrows();
  }, [columns, drops, rowWidth, stride, updateArrows]);

  const onScroll = () => {
    const row = rowRef.current;
    if (row && userScrolledRef.current) {
      startIndexRef.current = dropIndexFromScroll(row.scrollLeft, stride);
    }
    updateArrows();
  };

  const markUserScrolled = () => {
    userScrolledRef.current = true;
  };

  const page = (direction: 1 | -1) => {
    const row = rowRef.current;
    if (!row || rowWidth <= 0) {
      return;
    }
    userScrolledRef.current = true;
    const currentIndex = dropIndexFromScroll(row.scrollLeft, stride);
    const nextIndex = pagedDropIndex(currentIndex, direction, drops.length, columns);
    startIndexRef.current = nextIndex;
    row.scrollTo({
      left: dropScrollLeft(nextIndex, stride, rowIsRtl(row)),
      behavior: "smooth",
    });
  };

  return (
    <div className="gap-large flex flex-col">
      <h2 className="text-heading-small content-emphasis margin-none text-align-x-start">
        {dropsHeading ??
          translate("Heading.PlusDaysDailyDrops", undefined, plusDaysCopy.dailyDrops)}
      </h2>
      <div className="relative">
        <div
          ref={rowRef}
          className="gap-medium scroll-x flex flex-row [scroll-snap-type:x_mandatory] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onPointerDown={markUserScrolled}
          onScroll={onScroll}
          onTouchStart={markUserScrolled}
          onWheel={markUserScrolled}
        >
          {drops.map(drop => (
            <PlusDaysDropTile
              key={drop.id}
              drop={drop}
              isCompact={isCompact}
              nowMs={nowMs}
              tileWidth={tileWidth}
            />
          ))}
        </div>
        {canScroll.back ? (
          <div
            className={
              isRtl
                ? "absolute [right:0] [transform:translate(50%,-50%)] [z-index:5]"
                : "absolute [left:0] [transform:translate(-50%,-50%)] [z-index:5]"
            }
            style={{ top: tileWidth / 2 }}
          >
            <IconButton
              ariaLabel={translate("Action.Previous")}
              icon={isRtl ? "icon-regular-chevron-large-right" : "icon-regular-chevron-large-left"}
              isCircular
              size="Small"
              variant="OverMedia"
              onClick={() => {
                page(-1);
              }}
            />
          </div>
        ) : null}
        {canScroll.forward ? (
          <div
            className={
              isRtl
                ? "absolute [left:0] [transform:translate(-50%,-50%)] [z-index:5]"
                : "absolute [right:0] [transform:translate(50%,-50%)] [z-index:5]"
            }
            style={{ top: tileWidth / 2 }}
          >
            <IconButton
              ariaLabel={translate("Action.Next")}
              icon={isRtl ? "icon-regular-chevron-large-left" : "icon-regular-chevron-large-right"}
              isCircular
              size="Small"
              variant="OverMedia"
              onClick={() => {
                page(1);
              }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
};

export type PlusDaysSpotlightProps = {
  /** True while the app policy hides Plus entrypoints, or has not loaded yet. */
  isEntrypointDisabled: boolean;
};

const PlusDaysSpotlight: FC<PlusDaysSpotlightProps> = ({ isEntrypointDisabled }) => {
  const { translate } = useTranslation();
  const campaign = usePlusDaysCampaign();
  const nowMs = useNowMs(COUNTDOWN_TICK_MS);
  const live = campaign.data ?? null;
  const hasReportedShown = useRef(false);
  const hasReportedRedirect = useRef(false);

  useEffect(() => {
    if (!live || hasReportedShown.current) {
      return;
    }
    hasReportedShown.current = true;
    publishMetric(Event.PLUS_DAYS_PAGE_SHOWN);
  }, [live]);

  useEffect(() => {
    if (campaign.isFetching || live || hasReportedRedirect.current) {
      return;
    }
    hasReportedRedirect.current = true;
    publishMetric(Event.PLUS_DAYS_PAGE_REDIRECTED);
    window.location.href = getAbsoluteUrl("/plus");
  }, [campaign.isFetching, live]);

  if (campaign.isLoading) {
    return <LoadingView />;
  }

  if (!live) {
    return null;
  }

  const { drops, dropsHeading, hasPlus, subtitle, title, tryPlusCta } = live;
  const viewLabel = translate("Action.HollowBannerView", undefined, "View");
  // Subscribers get View. Everyone else gets "Try Plus for free" from eligibility.
  const ctaLabel = !hasPlus && tryPlusCta ? tryPlusCta : viewLabel;
  return (
    <section className="bg-surface-0 width-full margin-top-[-16px] relative">
      <div className="height-[422px] pointer-events-none absolute [inset:0_0_auto]">
        <div className="bg-surface-300 clip absolute [inset:0]">
          <img
            alt=""
            className="width-full height-full [object-fit:cover] [object-position:center]"
            src={plusDaysHero}
          />
          <img
            alt=""
            className="width-full height-full absolute [filter:blur(40px)] [inset:0] [mask-image:linear-gradient(180deg,transparent_40%,black_72%)] [object-fit:cover] [object-position:center]"
            src={plusDaysHero}
          />
        </div>
        <div className="height-[300px] absolute [-webkit-backdrop-filter:blur(50px)] [backdrop-filter:blur(50px)] [background-image:linear-gradient(180deg,transparent_0%,var(--color-surface-0)_62%)] [inset:auto_0_-86px] [mask-image:linear-gradient(180deg,transparent_0%,black_55%)]" />
      </div>
      <div className="padding-x-xlarge padding-bottom-xlarge padding-top-[300px] relative">
        <div className="margin-x-auto max-width-[970px] flex flex-col gap-[48px]">
          <div className="gap-xxlarge medium:flex-row medium:items-center medium:justify-between medium:[flex-wrap:wrap] flex flex-col items-start">
            <div className="gap-small flex flex-col">
              <h1 className="text-display-small content-emphasis margin-none">
                {title ?? translate("Heading.PlusDaysTitle", undefined, plusDaysCopy.title)}
              </h1>
              {subtitle ? (
                <p className="text-body-medium content-default margin-none">{subtitle}</p>
              ) : null}
            </div>
            {hasPlus || !isEntrypointDisabled ? (
              <Button
                as="a"
                className="min-width-[88px] max-width-full shrink-0"
                href={PLUS_DAYS_TAB_DEEP_LINK}
                size="Large"
                variant="Emphasis"
                onClick={openCampaign}
              >
                {ctaLabel}
              </Button>
            ) : null}
          </div>
          <PlusDaysDropCarousel drops={drops} dropsHeading={dropsHeading} nowMs={nowMs} />
        </div>
      </div>
    </section>
  );
};

export default PlusDaysSpotlight;
