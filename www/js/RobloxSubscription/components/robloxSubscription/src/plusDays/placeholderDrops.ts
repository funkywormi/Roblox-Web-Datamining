import type { CampaignItemType } from "./campaignTypes";
import type { PlusDaysCountdown } from "./countdown";

/**
 * English defaults for copy the campaign omits, and stand-in drops for tests.
 * An empty or failed SDUI response redirects to /plus instead of showing these drops.
 */
export const plusDaysCopy = {
  title: "Plus Days",
  subtitle: "3 new items every day, 24 hours only. Try Plus for free and explore its benefits.",
  tryPlus: "Try Plus for free",
  dailyDrops: "Daily drops",
  comingSoon: "Coming soon",
  plusExclusive: "Plus exclusive",
};

export type PlusDaysDrop = {
  id: string;
  name: string;
  /** Present on campaign drops so the thumbnail request can pick the asset or bundle endpoint. */
  itemType?: CampaignItemType;
  /**
   * What to request a thumbnail for. Unlike `id`, which is unique per tile, upcoming drops can
   * share one placeholder image here.
   */
  thumbnailId?: string;
  imageUrl?: string;
  /** Metadata line when there is no price, such as "Off sale" or "In 2 hrs". */
  detail?: string;
  /** Sale-window badge, such as "Ends in 2hrs". Wins over `countdown`. */
  endsInLabel?: string;
  /** Live label for a current drop's badge or an upcoming drop's metadata line. */
  countdown?: PlusDaysCountdown;
  price?: number;
  compareAtPrice?: number;
  /** Not yet revealed: the name is hidden. */
  isComingSoon?: boolean;
  /** The sale window has passed. The carousel opens on the first drop that is not expired. */
  isExpired?: boolean;
  /** A spawn effect, whose tile shows no "Ends in" badge. */
  isSpawnEffect?: boolean;
  /** Title from a future drop, such as "Coming soon". The tile falls back to copy when absent. */
  revealTitle?: string;
};

export const placeholderPlusDaysDrops: PlusDaysDrop[] = [
  {
    id: "1365767",
    name: "Valkyrie Helm",
    imageUrl:
      "https://tr.rbxcdn.com/180DAY-33ebc9fedab2e19a669b6686ad7a656b/150/150/Hat/Png/noFilter",
    detail: "Off sale",
  },
  {
    id: "11748356",
    name: "Clockwork's Shades",
    imageUrl:
      "https://tr.rbxcdn.com/180DAY-d239b55c4dd1c98964a60b962db50d05/150/150/FaceAccessory/Png/noFilter",
    endsInLabel: "Ends in 2hrs",
    price: 200,
    compareAtPrice: 500,
  },
  {
    id: "21070012",
    name: "Dominus Empyreus",
    imageUrl:
      "https://tr.rbxcdn.com/180DAY-6e4a60bf8300b35bae657874937adc28/150/150/Hat/Png/noFilter",
    endsInLabel: "Ends in 2hrs",
    price: 200,
    compareAtPrice: 500,
  },
  {
    id: "1285307",
    name: "Sparkle Time Fedora",
    imageUrl:
      "https://tr.rbxcdn.com/180DAY-021f90eeacf6ea627994dd5ce8365460/150/150/Hat/Png/noFilter",
    endsInLabel: "Ends in 2hrs",
    price: 200,
    compareAtPrice: 500,
  },
  {
    id: "1028606",
    name: "Red Baseball Cap",
    imageUrl:
      "https://tr.rbxcdn.com/180DAY-36bcd9cb2fecabb4e4dd264b13a01abf/150/150/Hat/Png/noFilter",
    detail: "In 2 hrs",
    isComingSoon: true,
  },
  {
    id: "24114402",
    name: "Brighteyes' Bloxy Cola Hat",
    imageUrl:
      "https://tr.rbxcdn.com/180DAY-5ff406b674b30c37fd0c93639d2cf480/150/150/Hat/Png/noFilter",
    detail: "In 2 days",
    isComingSoon: true,
  },
];
