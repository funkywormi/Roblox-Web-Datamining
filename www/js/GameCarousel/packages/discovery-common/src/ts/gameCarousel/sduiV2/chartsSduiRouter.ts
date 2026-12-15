import { useEffect } from "react";
import { createBrowserHistory } from "history";
import { window as browserWindow } from "@rbx/core-lib/browser";
import { QueryParamStore } from "@rbx/sdui-core";
import { subscribeToUrlChange } from "@rbx/www-common/navigation";
import { preserveHistorySessionGroups } from "../../common/utils/historySessionStore";
import { registerSduiClientRouter } from "../../sdui/v2/navigation/sduiClientRouter";
import {
  getChartsFilterResetKeyFromSearch,
  serializeChartsFiltersToSearch,
  type ChartsRequestFilters,
} from "./chartsPageConfiguration";

const browserHistory = createBrowserHistory();
const replaceChartsLocation = browserHistory.replace.bind(browserHistory);
// history v4 replace rewrites history.state as { key, state }. See-all's
// referral tracker and the filter rewrite both replace the current entry, so
// the registered session groups have to be put back on every replace.
browserHistory.replace = (path, state) => {
  preserveHistorySessionGroups(() => {
    replaceChartsLocation(path, state);
  });
};
export const chartsHistory = browserHistory;

type ResolvedFilterWrite = {
  resolvedFilterSearch: string;
  requestFilterSearch: string;
};

// Per pathname, the last resolved-filter write: the filters it put on the URL
// and the filters the feed was requested with. Kept for the document because
// the SDUI API store keeps that feed cached for as long, so a remount on Back
// can request it again with the same URL.
const resolvedFilterWrites = new Map<string, ResolvedFilterWrite>();

const chartsHistoryPath = (): string => {
  const { pathname, search, hash } = chartsHistory.location;
  return `${pathname}${search}${hash}`;
};

/** Sets the Charts history location to the current browser URL when it is stale or has no key. */
export function syncChartsHistoryWithWindow(): void {
  if (!browserWindow) {
    return;
  }

  const { pathname, search, hash } = browserWindow.location;
  const live = `${pathname}${search}${hash}`;
  if (live !== chartsHistoryPath() || chartsHistory.location.key == null) {
    chartsHistory.replace(live);
  }
}

/**
 * A user filter change is its own history entry so Back restores the previous
 * filters. Applying the selection already in the URL adds no entry.
 */
export function applyChartsFilter(filterSelections: ChartsRequestFilters): void {
  syncChartsHistoryWithWindow();
  const { pathname, search, hash } = chartsHistory.location;
  const nextSearch = serializeChartsFiltersToSearch(filterSelections, search);
  if (nextSearch === search) {
    return;
  }

  resolvedFilterWrites.delete(pathname);
  chartsHistory.push(`${pathname}${nextSearch}${hash}`);
}

export function replaceChartsUrlWithResolvedFilters(filters: ChartsRequestFilters): void {
  syncChartsHistoryWithWindow();
  if (!browserWindow) {
    return;
  }
  const { pathname, search, hash } = browserWindow.location;
  const nextSearch = serializeChartsFiltersToSearch(filters, search);
  if (nextSearch === search) {
    return;
  }

  resolvedFilterWrites.set(pathname, {
    resolvedFilterSearch: getChartsFilterResetKeyFromSearch(nextSearch),
    requestFilterSearch: getChartsFilterResetKeyFromSearch(search),
  });
  chartsHistory.replace(`${pathname}${nextSearch}${hash}`);
}

/**
 * The filter search a page's feed request should use for this URL. After a
 * resolved-filter write, the URL shows the server-resolved filters, but the
 * feed was requested without them, so this maps back to the original filters.
 */
export function getChartsRequestFilterSearch(pathname: string, search: string): string {
  const filterSearch = getChartsFilterResetKeyFromSearch(search);
  const write = resolvedFilterWrites.get(pathname);
  return write?.resolvedFilterSearch === filterSearch ? write.requestFilterSearch : filterSearch;
}

/**
 * Keeps QueryParamStore in sync with same-document URL writes, and lends the
 * Charts history to SDUI action handlers for as long as the Charts routes are
 * mounted to render what those handlers push.
 */
export function useBindChartsSduiRouter(): void {
  useEffect(() => {
    QueryParamStore.getInstance().syncFromUrl();

    const unregisterRouter = registerSduiClientRouter({
      push: routePath => {
        chartsHistory.push(routePath);
      },
    });
    const unsubscribeFromUrlChange = subscribeToUrlChange(() => {
      QueryParamStore.getInstance().syncFromUrl();
    });

    return () => {
      unregisterRouter();
      unsubscribeFromUrlChange();
    };
  }, []);
}
