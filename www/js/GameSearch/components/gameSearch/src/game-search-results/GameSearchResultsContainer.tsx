import { useMemo, type JSX } from "react";
import type { TranslateFunction } from "@rbx/core-scripts/react";
import { usePageSession } from "@rbx/discovery-common/session";
import { Loading } from "@rbx/sdui-common";
import { SduiPageEntryPoint, type SduiEntryPointLoadingProps } from "@rbx/sdui-core/client";
import { Capability, capitalizeFirst } from "@rbx/sdui-core";

import { getKeyword } from "@rbx/discovery-common/utils";
import {
  useVerticalScrollTracker,
  PageContext,
  OmniSearchType,
  EventStreamMetadata,
  SessionInfoType,
} from "@rbx/discovery-common/telemetry";
import { useSearchSessionForTab } from "../common/contexts/SearchTabSessionContext";
import { useSearchResultsStatusMessages } from "../common/hooks/useSearchResultsStatusMessages";
import {
  SearchApiVerticalType,
  buildSearchApiRequestConfig,
} from "../common/services/searchService";
import { getSduiServices } from "../common/services/sduiServices";
import { normalizeKeyword } from "../common/utils/keywordUtils";
import "../common/styles/searchResults.scss";
import { SEARCH_RESULTS_FEED_IDENTIFIER } from "../common/constants/searchConstants";

const GAME_SEARCH_RESULTS_APP_PAGE = PageContext.SearchPage;
const GAME_SEARCH_RESULTS_SURFACE_KEY = PageContext.SearchPage;

const getGameSearchResultsPageKey = (omniSearchSessionId: string) =>
  `${PageContext.SearchPage}-game-${omniSearchSessionId}`;

// Must match the template ACTION_TYPE_REFRESH_FROM_API and LOAD_MORE_FROM_API config keys.
const getGameSearchResultsConfigKey = (gamesTabSessionId: string): string =>
  `${capitalizeFirst(PageContext.SearchPage)}-game-${gamesTabSessionId}`;

const SDUI_PAGE_ENTRY_POINT_IDENTIFIERS = { rootIdentifier: SEARCH_RESULTS_FEED_IDENTIFIER };

const GameSearchResultsLoading = ({ statusMessages }: SduiEntryPointLoadingProps) => (
  <Loading ariaLabel={statusMessages.loadingAriaLabel} />
);

type GameSearchResultsContainerProps = {
  translate: TranslateFunction;
};

export const GameSearchResultsContainer = ({
  translate,
}: GameSearchResultsContainerProps): JSX.Element => {
  useVerticalScrollTracker(PageContext.SearchPage);
  const statusMessages = useSearchResultsStatusMessages(translate);
  const keyword = normalizeKeyword(getKeyword());

  const omniSearchSessionId = usePageSession();
  // The session is part of the page key so its reporter and API cache stay scoped together.
  const pageKey = getGameSearchResultsPageKey(omniSearchSessionId);
  const gamesTabSessionId = useSearchSessionForTab("games");
  const configKey = getGameSearchResultsConfigKey(gamesTabSessionId);

  const services = getSduiServices({
    translate,
    pageKey,
    appPage: GAME_SEARCH_RESULTS_APP_PAGE,
    omniSearchSessionId,
  });

  const requestConfig = useMemo(
    () =>
      buildSearchApiRequestConfig({
        verticalType: SearchApiVerticalType.GAME,
        keyword,
        omniSearchSessionId,
        tabSpecificSessionId: gamesTabSessionId,
        surfaceKey: GAME_SEARCH_RESULTS_SURFACE_KEY,
        configKey,
        clientCapabilities: {
          enabledCapabilities: [Capability.SUPPORTS_SAFETY_RESOURCE_BANNER],
        },
      }),
    [keyword, configKey, omniSearchSessionId, gamesTabSessionId],
  );

  const additionalAnalyticsData = useMemo(
    () => ({
      [SessionInfoType.GameSearchSessionInfo]: omniSearchSessionId,
      [EventStreamMetadata.OmniSearchType]: OmniSearchType.Games,
      searchKeyword: keyword,
    }),
    [omniSearchSessionId, keyword],
  );

  return (
    <div className="search-results-page flex padding-x-[10px]">
      <div className="width-full min-width-0">
        <SduiPageEntryPoint
          services={services}
          statusMessages={statusMessages}
          LoadingComponent={GameSearchResultsLoading}
          requestConfig={requestConfig}
          identifiers={SDUI_PAGE_ENTRY_POINT_IDENTIFIERS}
          containerClassName="width-full min-width-0"
          additionalAnalyticsData={additionalAnalyticsData}
        />
      </div>
    </div>
  );
};

export default GameSearchResultsContainer;
