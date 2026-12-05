import { create, toJson } from "@bufbuild/protobuf";
import { Url } from "@rbx/core-lib/url";
import environmentUrls from "@rbx/environment-urls";
import {
  asNonEmptyString,
  tryGetPathFromData,
  type SduiApiResponse,
  ClientCapabilitiesSchema,
  GetSearchResultsPageResponseSchema,
  Platform,
  streamingFeedMergeStrategy,
  type ApiRequestConfig,
  type ClientCapabilities,
} from "@rbx/sdui-core";
import { SEARCH_RESULTS_FEED_IDENTIFIER } from "../constants/searchConstants";

const { apiGatewayUrl } = environmentUrls;

export const SearchApiVerticalType = {
  BLENDED: "blended",
  GAME: "game",
} as const;
export type SearchApiVerticalType =
  (typeof SearchApiVerticalType)[keyof typeof SearchApiVerticalType];

const SEARCH_API_RESULTS_PAGE_STREAM_PATH = "/search-api/v1/search-results-page-stream";

const SEARCH_API_PAGE_PROTO_SCHEMA = GetSearchResultsPageResponseSchema;

const SEARCH_API_RESPONSE_FORMAT = "protobuf" as const;

export type SearchApiRequestParams = {
  verticalType: SearchApiVerticalType;
  keyword: string;
  omniSearchSessionId: string;
  tabSpecificSessionId: string;
};

export const buildSearchApiRequestUrl = (): Url => {
  const url = `${apiGatewayUrl}${SEARCH_API_RESULTS_PAGE_STREAM_PATH}`;

  return Url.parse(url).getOrThrow();
};

export type SearchApiClientCapabilities = Partial<
  Pick<
    ClientCapabilities,
    | "enabledCapabilities"
    | "protoVersion"
    | "registeredUiComponentTypes"
    | "registeredActionTypes"
    | "runtimeFlagValues"
  >
>;

export type SearchApiRequestConfigParams = SearchApiRequestParams & {
  surfaceKey: string;
  configKey: string;
  /** Advertise a feature only once this web client implements its full contract. */
  clientCapabilities?: SearchApiClientCapabilities;
};

const getSearchFeedNextPageToken = (response: SduiApiResponse): string | undefined => {
  const feed = response.pageEntries.find(
    entry => entry.pageEntry.identifier === SEARCH_RESULTS_FEED_IDENTIFIER,
  );
  const kind = tryGetPathFromData(feed?.inputData, ["entryMap", "games", "inputData", "kind"]);
  if (tryGetPathFromData(kind, ["kind"]) !== "experienceCarousel") return undefined;
  return asNonEmptyString(tryGetPathFromData(kind, ["value", "nextPageToken"]));
};

function getPaginationPropsForVertical(
  verticalType: SearchApiVerticalType,
  buildBody: (pageToken?: string) => string,
): Pick<ApiRequestConfig, "buildNextPageUrl" | "buildNextPageBody"> {
  if (verticalType !== SearchApiVerticalType.GAME) return {};
  return {
    buildNextPageUrl: response =>
      getSearchFeedNextPageToken(response) ? buildSearchApiRequestUrl() : undefined,
    buildNextPageBody: response => {
      const token = getSearchFeedNextPageToken(response);
      return token ? buildBody(token) : undefined;
    },
  };
}

export function buildSearchApiRequestConfig({
  verticalType,
  keyword,
  omniSearchSessionId,
  tabSpecificSessionId,
  surfaceKey,
  configKey,
  clientCapabilities,
}: SearchApiRequestConfigParams): ApiRequestConfig {
  const buildBody = (pageToken?: string): string =>
    JSON.stringify({
      searchQuery: keyword,
      globalSessionId: omniSearchSessionId,
      sessionId: tabSpecificSessionId,
      verticalType,
      ...(pageToken ? { pageToken } : {}),
      clientCapabilities: toJson(
        ClientCapabilitiesSchema,
        create(ClientCapabilitiesSchema, {
          ...clientCapabilities,
          platform: Platform.WEB,
        }),
      ),
    });

  const body = buildBody();

  return {
    ...getPaginationPropsForVertical(verticalType, buildBody),
    url: buildSearchApiRequestUrl(),
    surfaceKey,
    configKey,
    postConfig: {
      body,
      contentType: "application/json",
      // Query and capability changes must not reuse a different POST's cached response.
      bodyKey: body,
    },
    enableStreaming: true,
    mergeStrategy: streamingFeedMergeStrategy,
    responseFormat: SEARCH_API_RESPONSE_FORMAT,
    protoSchema: SEARCH_API_PAGE_PROTO_SCHEMA,
    buildRefreshUrl: buildSearchApiRequestUrl,
  };
}
