import { CatalogApi, Configuration } from "@rbx/client-catalog/v1";

import { getBEDEV1ServiceBasePath } from "../utils/getBasePaths";
import { getDomainInfo } from "../utils/getDomainInfo";

const domainInfo = getDomainInfo(window.location.hostname);
const configuration = new Configuration({
  robloxSiteDomain: domainInfo.rootDomain,
  basePath: getBEDEV1ServiceBasePath(domainInfo.rootDomain, "catalog"),
  credentials: "include",
});

const catalogApi = new CatalogApi(configuration);

/** The asset's catalog name, or null when the catalog has none. */
export const getAssetName = async (assetId: number): Promise<string | null> => {
  const details = await catalogApi.v1CatalogItemsItemIdDetailsGet({
    itemId: assetId,
    itemType: "Asset",
  });
  return details.name ?? null;
};
