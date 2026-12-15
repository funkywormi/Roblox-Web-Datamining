import { plusDaysCopy } from "./placeholderDrops";

import type { CampaignDropsHero, CampaignHeroDrop, CampaignPageResponse } from "./campaignTypes";
import type { PlusDaysDrop } from "./placeholderDrops";

/** Key in `localizedLiterals` for the carousel heading. */
const DAILY_DROPS_HEADING = "Feature.Avatar.Heading.CampaignDailyDrops";

/** Label for a free drop. The templates give the mapKey that holds it in `localizedLiterals`. */
const PLUS_EXCLUSIVE = { namespace: "Feature.Avatar", key: "Label.CampaignPlusExclusive" };

const SPAWN_EFFECTS_HERO = "CampaignSpawnEffectsHero";
const SPAWN_EFFECT_TILE = "CampaignSpawnEffectTile";
/** AvatarSpawnEffect, which hydration names or numbers depending on the response builder. */
const SPAWN_EFFECT_ASSET_TYPES = new Set(["AvatarSpawnEffect", "97"]);

export type PlusDaysCampaignView = {
  title?: string;
  subtitle?: string;
  /** True when the user already has Plus, including a claimed free week. */
  hasPlus?: boolean;
  /** "Try Plus for free" from eligibility, only while the user can still claim. */
  tryPlusCta?: string;
  /** Carousel heading from localizedLiterals. Absent when the response does not send it. */
  dropsHeading?: string;
  drops: PlusDaysDrop[];
};

const FUTURE_TILE = "FutureTile";
const EXPIRED_TILE = "ExpiredTile";

const parseRobux = (value: string | number | undefined): number | undefined => {
  if (value == null || value === "") {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/** Unix seconds from protobuf JSON (an int64, so usually a string) to ms. */
const secondsToMs = (value: string | number | undefined): number | undefined => {
  if (value == null || value === "") {
    return undefined;
  }
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined;
};

/** The item discount sort when the page also has the spawn effects sort, otherwise the first. */
const findDropsHero = (page: CampaignPageResponse): CampaignDropsHero | undefined => {
  let spawnEffectsHero: CampaignDropsHero | undefined;
  for (const entry of page.pageEntries ?? []) {
    const rows = entry.inputData?.verticalFeed?.entryMap;
    if (!rows) {
      continue;
    }
    for (const row of Object.values(rows)) {
      const hero = row.inputData?.campaignDropsHero;
      if (!hero) {
        continue;
      }
      if (row.robloxComponent !== SPAWN_EFFECTS_HERO) {
        return hero;
      }
      spawnEffectsHero ??= hero;
    }
  }
  return spawnEffectsHero;
};

const findMapKey = (node: unknown, namespace: string, key: string): string | undefined => {
  if (!node || typeof node !== "object") {
    return undefined;
  }
  const { translation } = node as { translation?: unknown };
  if (translation && typeof translation === "object") {
    const named = translation as { namespace?: unknown; key?: unknown; mapKey?: unknown };
    if (named.namespace === namespace && named.key === key && typeof named.mapKey === "string") {
      return named.mapKey;
    }
  }
  for (const child of Object.values(node)) {
    const mapKey = findMapKey(child, namespace, key);
    if (mapKey) {
      return mapKey;
    }
  }
  return undefined;
};

const plusExclusiveLabel = (page: CampaignPageResponse): string => {
  const mapKey = findMapKey(page.templates, PLUS_EXCLUSIVE.namespace, PLUS_EXCLUSIVE.key);
  return (mapKey ? page.localizedLiterals?.[mapKey] : undefined) ?? plusDaysCopy.plusExclusive;
};

const hydratedItem = (page: CampaignPageResponse, drop: CampaignHeroDrop) => {
  if (!drop.itemId) {
    return undefined;
  }
  const hydration = page.hydrationData;
  return drop.itemType === "Bundle"
    ? hydration?.marketplaceBundle?.[drop.itemId]
    : hydration?.marketplaceAsset?.[drop.itemId];
};

/**
 * Oldest first, so expired drops lead and upcoming ones trail whatever order the server sends.
 * Drops that share a start keep the server's order. Without a start on every drop, leaves the
 * order alone.
 */
const inDisplayOrder = (drops: CampaignHeroDrop[]): CampaignHeroDrop[] => {
  const starts = drops.map(drop => secondsToMs(drop.startsAt));
  if (starts.some(start => start == null)) {
    return drops;
  }
  return drops
    .map((drop, index) => ({ drop, index, start: starts[index] ?? 0 }))
    .sort((a, b) => a.start - b.start || a.index - b.index)
    .map(({ drop }) => drop);
};

const mapDrop = (
  page: CampaignPageResponse,
  drop: CampaignHeroDrop,
  index: number,
  nowMs: number,
  plusExclusive: string,
): PlusDaysDrop => {
  const startsAtMs = secondsToMs(drop.startsAt);
  const endsAtMs = secondsToMs(drop.endsAt);
  // The server names the tile for its own clock. A device clock that runs fast would otherwise
  // expire today's drops and reveal upcoming ones early. Timestamps are the fallback, and they
  // still drive the countdown and the sort.
  const named = drop.robloxComponent;
  const isExpired = named ? named.endsWith(EXPIRED_TILE) : endsAtMs != null && endsAtMs <= nowMs;
  const isUpcoming = named
    ? named.endsWith(FUTURE_TILE)
    : !isExpired && startsAtMs != null && startsAtMs > nowMs;
  // A drop with no item id has nothing to reveal, whatever its state.
  const isComingSoon = isUpcoming || !drop.itemId;
  const item = isComingSoon ? undefined : hydratedItem(page, drop);
  const salePrice = isExpired ? undefined : parseRobux(item?.price);
  // Free to Plus members, so the tile names that instead of a price of 0.
  const isPlusExclusive = salePrice === 0;
  const price = isPlusExclusive ? undefined : salePrice;
  const originalPrice = parseRobux(item?.originalPrice);

  return {
    // The server sends an empty or shared placeholder item id for upcoming drops, so it cannot key
    // them. Their position can.
    id: isComingSoon ? `upcoming-${index}` : (drop.itemId ?? `drop-${index}`),
    thumbnailId: drop.itemId === "" ? undefined : drop.itemId,
    name: item?.name ?? "",
    itemType: drop.itemType,
    isComingSoon,
    isExpired,
    price,
    compareAtPrice:
      price != null && originalPrice != null && originalPrice > price ? originalPrice : undefined,
    countdown: isExpired
      ? undefined
      : {
          targetMs: isUpcoming ? startsAtMs : endsAtMs,
          format: drop.countdownFormat,
          fallback: drop.countdownDefault,
        },
    detail: isPlusExclusive
      ? plusExclusive
      : price == null
        ? (drop.subtitle ?? (isExpired ? drop.countdownDefault : undefined))
        : undefined,
    ...(isComingSoon && drop.title ? { revealTitle: drop.title } : {}),
    ...(named === SPAWN_EFFECT_TILE || SPAWN_EFFECT_ASSET_TYPES.has(item?.assetType ?? "")
      ? { isSpawnEffect: true }
      : {}),
  };
};

/**
 * Returns null when the page has no drops hero, so the caller can leave for /plus.
 */
export const mapCampaignHero = (
  page: CampaignPageResponse,
  nowMs: number = Date.now(),
): PlusDaysCampaignView | null => {
  const hero = findDropsHero(page);
  const drops = hero?.drops;
  if (!hero || !drops || drops.length === 0) {
    return null;
  }

  const dropsHeading = page.localizedLiterals?.[DAILY_DROPS_HEADING];
  const plusExclusive = plusExclusiveLabel(page);

  return {
    title: hero.title,
    subtitle: hero.description,
    ...(dropsHeading ? { dropsHeading } : {}),
    drops: inDisplayOrder(drops).map((drop, index) =>
      mapDrop(page, drop, index, nowMs, plusExclusive),
    ),
  };
};
