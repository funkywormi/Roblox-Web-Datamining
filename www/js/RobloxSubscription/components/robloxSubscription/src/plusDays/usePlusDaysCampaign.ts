import { useQuery } from "@tanstack/react-query";

import { fetchPlusDaysCampaign } from "./campaignClient";
import { nextCountdownRefresh } from "./countdown";

import type { PlusDaysCampaignView } from "./mapCampaignHero";

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 500;
const MIN_REFETCH_MS = 5000;
// Once a boundary has passed, keep asking until the server moves the drop on.
const BOUNDARY_POLL_MS = 60 * 1000;
// setInterval treats anything past a signed 32-bit int as immediate.
const MAX_REFETCH_MS = 2 ** 31 - 1;

const statusOf = (error: unknown): number | undefined => {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }
  // core-scripts http rejects with the response itself. fullError rejects with the Axios error,
  // whose status is nested.
  if ("status" in error && typeof error.status === "number") {
    return error.status;
  }
  if (
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "status" in error.response &&
    typeof error.response.status === "number"
  ) {
    return error.response.status;
  }
  return undefined;
};

const isNotFound = (error: unknown): boolean => statusOf(error) === 404;

/**
 * Refetches when a drop enters its last hour, and just after the next drop starts or ends.
 * The last-hour refetch picks up the minutes format. A day's drops roll over on an open page.
 * A target that has already passed keeps polling every minute. One refetch can land before the
 * server flips the drop, or fail, and stopping there would leave the open page stale until the
 * next day.
 */
const refetchAtNextBoundary = (data: PlusDaysCampaignView | null | undefined): number | false => {
  const nowMs = Date.now();
  const countdowns = data?.drops.map(drop => drop.countdown) ?? [];
  const target = nextCountdownRefresh(countdowns, nowMs);
  if (target != null) {
    return Math.min(Math.max(target - nowMs + 1000, MIN_REFETCH_MS), MAX_REFETCH_MS);
  }
  const waitingOnServer = countdowns.some(countdown => countdown?.targetMs != null);
  return waitingOnServer ? BOUNDARY_POLL_MS : false;
};

export const usePlusDaysCampaign = () =>
  useQuery({
    queryKey: ["plus-days-campaign"],
    queryFn: fetchPlusDaysCampaign,
    // A 404 means the campaign is not live, which will not change in a moment. Anything else may
    // be a blip, and failing sends the user to /plus.
    retry: (failureCount, error) => failureCount < MAX_RETRIES && !isNotFound(error),
    retryDelay: RETRY_DELAY_MS,
    refetchInterval: refetchAtNextBoundary,
    // A hidden page skips interval refetches otherwise, and this page's client doesn't refetch on focus.
    refetchIntervalInBackground: true,
  });
