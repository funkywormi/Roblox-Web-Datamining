import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getFullRatingIcon, type FullRatingIcon } from "./ratingDisplay";
import { requestRatingDisplay } from "./ratingDisplayBatcher";

const STALE_TIME_MS = 5 * 60 * 1000;

export const ratingDisplayQueryKey = (universeId: number) =>
  ["experienceGuidelinesRatingDisplay", universeId] as const;

/**
 * Full rating icon for a universe, or null when there is nothing to draw: the universe id is
 * missing, the request is in flight or failed, or EGS returned no drawable IARC icon.
 * Rollout is not checked here. batch-rating-display returns a content-maturity rating outside
 * the IARC rollout, and getFullRatingIcon drops anything that is not an authority logo.
 */
export function useFullRatingIcon(universeId: number | null | undefined): FullRatingIcon | null {
  const validUniverseId = universeId != null && universeId > 0 ? universeId : null;

  const { data: displayRating } = useQuery({
    queryKey: ratingDisplayQueryKey(validUniverseId ?? 0),
    queryFn: () => requestRatingDisplay(validUniverseId ?? 0),
    enabled: validUniverseId !== null,
    staleTime: STALE_TIME_MS,
    retry: 1,
  });

  return useMemo(() => {
    if (validUniverseId === null) {
      return null;
    }
    return getFullRatingIcon(displayRating);
  }, [validUniverseId, displayRating]);
}
