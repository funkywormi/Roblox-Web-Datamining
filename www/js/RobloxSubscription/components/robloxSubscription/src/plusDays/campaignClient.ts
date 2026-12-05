import * as http from "@rbx/core-scripts/http";

import { mapCampaignHero } from "./mapCampaignHero";
import { getBEDEV1ServiceBasePath, getBEDEV2ServiceBasePath } from "../utils/getBasePaths";
import { getDomainInfo } from "../utils/getDomainInfo";

import type {
  CampaignEligibility,
  CampaignItemType,
  CampaignPageResponse,
  ThumbnailBatchResponse,
} from "./campaignTypes";
import type { PlusDaysCampaignView } from "./mapCampaignHero";
import type { PlusDaysDrop } from "./placeholderDrops";

const rootDomain = () => getDomainInfo(window.location.hostname).rootDomain;

const campaignUrl = (path: string) =>
  `${getBEDEV2ServiceBasePath(rootDomain(), "marketplace-widgets")}/v1/campaign/${path}`;

const thumbnailUrl = (itemType: CampaignItemType | undefined) =>
  `${getBEDEV1ServiceBasePath(rootDomain(), "thumbnails")}${
    itemType === "Bundle" ? "/v1/bundles/thumbnails" : "/v1/assets"
  }`;

const thumbnailParams = (itemType: CampaignItemType | undefined, ids: string[]) =>
  itemType === "Bundle"
    ? { bundleIds: ids.join(","), size: "150x150", format: "Png" }
    : { assetIds: ids.join(","), size: "150x150", format: "Png", isCircular: false };

const fetchThumbnailUrls = async (
  itemType: CampaignItemType | undefined,
  ids: string[],
): Promise<Map<string, string>> => {
  const urls = new Map<string, string>();
  if (ids.length === 0) {
    return urls;
  }

  const response = await http.get<ThumbnailBatchResponse>(
    { url: thumbnailUrl(itemType), withCredentials: true },
    thumbnailParams(itemType, ids),
  );
  for (const thumbnail of response.data.data ?? []) {
    if (thumbnail.state === "Completed" && thumbnail.imageUrl && thumbnail.targetId != null) {
      urls.set(String(thumbnail.targetId), thumbnail.imageUrl);
    }
  }
  return urls;
};

const withThumbnails = async (drops: PlusDaysDrop[]): Promise<PlusDaysDrop[]> => {
  // Upcoming drops are included: their item id, when the server sends one, is the shared
  // placeholder image rather than a hidden item.
  const thumbnailIdsOf = (itemType: CampaignItemType) => [
    ...new Set(
      drops
        .filter(
          drop => drop.thumbnailId && (drop.itemType === "Bundle") === (itemType === "Bundle"),
        )
        .map(drop => drop.thumbnailId ?? ""),
    ),
  ];
  const [assets, bundles] = await Promise.all([
    fetchThumbnailUrls("Asset", thumbnailIdsOf("Asset")),
    fetchThumbnailUrls("Bundle", thumbnailIdsOf("Bundle")),
  ]);

  return drops.map(drop => ({
    ...drop,
    imageUrl: drop.thumbnailId
      ? (drop.itemType === "Bundle" ? bundles : assets).get(drop.thumbnailId)
      : undefined,
  }));
};

/** Whether this user sees the campaign. The server answers not eligible rather than failing. */
const fetchCampaignEligibility = async (): Promise<CampaignEligibility> => {
  const response = await http.get<CampaignEligibility>({
    url: campaignUrl("eligibility"),
    withCredentials: true,
    headers: { Accept: "application/json" },
  });
  return response.data;
};

/**
 * Reads the Plus Days drops hero. Returns null when the user is not eligible or the page has no
 * drops. A failed request throws, so the page can leave for /plus in either case.
 * Thumbnail failures keep the drops and omit the images.
 */
export const fetchPlusDaysCampaign = async (): Promise<PlusDaysCampaignView | null> => {
  const eligibility = await fetchCampaignEligibility();
  if (!eligibility.isEligible) {
    return null;
  }

  const response = await http.post<CampaignPageResponse>(
    {
      url: campaignUrl("sdui"),
      withCredentials: true,
      headers: { Accept: "application/json" },
    },
    { requestId: crypto.randomUUID(), screenSize: "medium" },
  );
  const view = mapCampaignHero(response.data);
  if (!view) {
    return null;
  }
  // Claimed already took the free week, so those users get View rather than "Try Plus for free".
  const hasPlus = eligibility.eventStatus === "Subscribed" || eligibility.eventStatus === "Claimed";
  const tryPlusCta =
    eligibility.eventStatus === "Eligible"
      ? eligibility.localizedStrings?.["Feature.RobloxSubscription.Action.TTClaim"]
      : undefined;
  const withStatus = {
    ...view,
    hasPlus,
    ...(tryPlusCta ? { tryPlusCta } : {}),
  };
  try {
    return { ...withStatus, drops: await withThumbnails(view.drops) };
  } catch {
    return withStatus;
  }
};
