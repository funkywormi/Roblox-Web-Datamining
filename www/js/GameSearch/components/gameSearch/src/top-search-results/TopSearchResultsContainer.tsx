import { useMemo } from "react";
import type { TranslateFunction } from "@rbx/core-scripts/react";
import { usePageSession } from "@rbx/discovery-common/session";
import { Loading } from "@rbx/sdui-common";
import { SduiPageEntryPoint, type SduiEntryPointLoadingProps } from "@rbx/sdui-core/client";
import { Capability } from "@rbx/sdui-core";

import { getKeyword } from "@rbx/discovery-common/utils";
import {
  PageContext,
  OmniSearchType,
  EventStreamMetadata,
  SessionInfoType,
} from "@rbx/discovery-common/telemetry";
import { useSearchResultsStatusMessages } from "../common/hooks/useSearchResultsStatusMessages";
import {
  SearchApiVerticalType,
  buildSearchApiRequestConfig,
} from "../common/services/searchService";
import { useSearchSessionForTab } from "../common/contexts/SearchTabSessionContext";
import { getSduiServices } from "../common/services/sduiServices";
import { useIsSearchResultsFeedEmpty } from "../common/hooks/useIsSearchResultsFeedEmpty";
import { normalizeKeyword } from "../common/utils/keywordUtils";
import "../common/styles/searchResults.scss";
import { SEARCH_RESULTS_FEED_IDENTIFIER } from "../common/constants/searchConstants";

const TOP_SEARCH_RESULTS_APP_PAGE = PageContext.SearchPage;
const TOP_SEARCH_RESULTS_SURFACE_KEY = PageContext.SearchPage;
const NO_SEARCH_RESULTS_KEY = "LabelNoSearchResults";

const getTopSearchResultsPageKey = (omniSearchSessionId: string) =>
  `${PageContext.SearchPage}-${omniSearchSessionId}`;

const SDUI_PAGE_ENTRY_POINT_IDENTIFIERS = { rootIdentifier: SEARCH_RESULTS_FEED_IDENTIFIER };

const TopSearchResultsLoading = ({ statusMessages }: SduiEntryPointLoadingProps) => (
  <Loading ariaLabel={statusMessages.loadingAriaLabel} />
);

type TopSearchResultsContainerProps = {
  translate: TranslateFunction;
};

export const TopSearchResultsContainer = ({ translate }: TopSearchResultsContainerProps) => {
  const statusMessages = useSearchResultsStatusMessages(translate);
  const keyword = normalizeKeyword(getKeyword());

  const omniSearchSessionId = usePageSession();
  // The session is part of the page key so its reporter and API cache stay scoped together.
  const pageKey = getTopSearchResultsPageKey(omniSearchSessionId);
  const topTabSessionId = useSearchSessionForTab("top");

  const services = getSduiServices({
    translate,
    pageKey,
    appPage: TOP_SEARCH_RESULTS_APP_PAGE,
    omniSearchSessionId,
  });

  const requestConfig = useMemo(
    () =>
      buildSearchApiRequestConfig({
        verticalType: SearchApiVerticalType.BLENDED,
        keyword,
        omniSearchSessionId,
        tabSpecificSessionId: topTabSessionId,
        surfaceKey: TOP_SEARCH_RESULTS_SURFACE_KEY,
        configKey: pageKey,
        clientCapabilities: {
          enabledCapabilities: [Capability.SUPPORTS_SAFETY_RESOURCE_BANNER],
        },
      }),
    [keyword, pageKey, omniSearchSessionId, topTabSessionId],
  );

  const additionalAnalyticsData = useMemo(
    () => ({
      [SessionInfoType.GameSearchSessionInfo]: omniSearchSessionId,
      [EventStreamMetadata.OmniSearchType]: OmniSearchType.TopResults,
      searchKeyword: keyword,
    }),
    [omniSearchSessionId, keyword],
  );

  const isEmpty = useIsSearchResultsFeedEmpty(
    services.apiStore,
    pageKey,
    SEARCH_RESULTS_FEED_IDENTIFIER,
  );

  return (
    <div className="search-results-page flex padding-x-[10px]">
      {isEmpty ? (
        // Currently, app and web both handle no-results on the client
        <div data-testid="game-search-no-results" className="shrink-0 font-bold">
          {translate(NO_SEARCH_RESULTS_KEY)}
        </div>
      ) : null}
      <SduiPageEntryPoint
        services={services}
        statusMessages={statusMessages}
        LoadingComponent={TopSearchResultsLoading}
        requestConfig={requestConfig}
        identifiers={SDUI_PAGE_ENTRY_POINT_IDENTIFIERS}
        containerClassName="width-full min-width-0"
        additionalAnalyticsData={additionalAnalyticsData}
      />
    </div>
  );
};

export default TopSearchResultsContainer;
