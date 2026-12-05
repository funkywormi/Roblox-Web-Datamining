import { MESSAGE_TABS } from "./constants";
import { parseMessageRoute } from "./hooks/useMessageRoute";
import {
  getAnnouncementsMetadata,
  getMessagesByPageToken,
  getPrivateMessagesRules,
} from "./services/privateMessagesService";
import type {
  AnnouncementsMetadata,
  MessagePage,
  MessageRoute,
  PrivateMessagesRules,
} from "./types";

// Cursor mode applies to inbox, sent, and archive. A page past the first without a token (an offset
// bookmark such as `?page=3`) still loads by page number.
export const shouldLoadByPageToken = (route: MessageRoute): boolean =>
  route.tab !== MESSAGE_TABS.notifications && (route.pageToken != null || route.page <= 1);

// What the page waits on when it opens. The message page is keyed by the route it was loaded for.
type StartupRequests = {
  rules: Promise<PrivateMessagesRules>;
  announcementsMetadata: Promise<AnnouncementsMetadata>;
};

type StartupRequestName = keyof StartupRequests;

const requests: { [K in StartupRequestName]: () => StartupRequests[K] } = {
  rules: () => getPrivateMessagesRules(),
  announcementsMetadata: () => getAnnouncementsMetadata(),
};

// An unused prefetch older than this is dropped, so a later visit doesn't show stale data.
const MAX_PREFETCH_AGE_MS = 10_000;

const messagePageKey = (route: MessageRoute): string => `${route.tab}|${route.pageToken ?? ""}`;

let prefetched: Partial<StartupRequests> = {};
let prefetchedPage: { key: string; request: Promise<MessagePage> } | undefined;
let prefetchedAt = 0;
// Once the page has started fetching, a late prefetch would only duplicate its requests.
let pageStarted = false;

// Avoids an unhandled rejection before the page takes the request.
const quiet = <T>(request: Promise<T>): Promise<T> => {
  request.catch(() => undefined);
  return request;
};

const isFresh = (): boolean => performance.now() - prefetchedAt <= MAX_PREFETCH_AGE_MS;

/**
 * Starts the startup requests early. Next.js calls this while the page chunk downloads; .NET
 * doesn't. The message page is prefetched only for a list route, the one the page loads by token.
 */
export const prefetchPrivateMessagesStartupRequests = (): void => {
  if (pageStarted) {
    return;
  }
  prefetchedAt = performance.now();
  prefetched = {
    rules: quiet(requests.rules()),
    announcementsMetadata: quiet(requests.announcementsMetadata()),
  };
  const route = parseMessageRoute();
  prefetchedPage =
    route.conversationId == null && shouldLoadByPageToken(route)
      ? {
          key: messagePageKey(route),
          request: quiet(getMessagesByPageToken(route.tab, route.pageToken)),
        }
      : undefined;
};

/** Returns the prefetched request once, else starts a fresh one. */
export const takeStartupRequest = <K extends StartupRequestName>(name: K): StartupRequests[K] => {
  pageStarted = true;
  const request = isFresh() ? prefetched[name] : undefined;
  prefetched = { ...prefetched, [name]: undefined };
  return request ?? requests[name]();
};

/**
 * Returns the prefetched page for `route` once, else loads it. `prefetched` says which, so the
 * caller can label the load it actually shows.
 */
export const takeMessagePageByToken = (
  route: MessageRoute,
): { page: Promise<MessagePage>; prefetched: boolean } => {
  pageStarted = true;
  const match =
    prefetchedPage !== undefined && prefetchedPage.key === messagePageKey(route) && isFresh()
      ? prefetchedPage.request
      : undefined;
  prefetchedPage = undefined;
  return match
    ? { page: match, prefetched: true }
    : { page: getMessagesByPageToken(route.tab, route.pageToken), prefetched: false };
};

/**
 * Drops an unused prefetched page. Call it when the first load doesn't take the page, so a later
 * visit can't get it after a mark-read or archive has made it stale.
 */
export const discardPrefetchedPage = (): void => {
  pageStarted = true;
  prefetchedPage = undefined;
};
