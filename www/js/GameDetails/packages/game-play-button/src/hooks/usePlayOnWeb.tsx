import type React from "react";
import { useCallback } from "react";
import { openPlayOnWeb, type TOpenPlayOnWebParams } from "../utils/openPlayOnWeb";
import { firePlayOnWebImpressionCounter } from "../utils/playOnWebTelemetryCounters";
import useLaunchGameWithPlayableUxTreatment from "./useLaunchGameWithPlayableUxTreatment";
import type { TPlayButtonPageContext } from "../types/playButtonTypes";

/**
 * Returns play on web along with the treatment modal to use if it exists, and the impression
 * report for the same source as the click. The caller needs to display the treatment modal.
 * `skipPlayabilityFetch` skips the treatment, for a click that already went through it.
 */
const usePlayOnWeb = (
  {
    placeId,
    rootPlaceId,
    universeId,
    privateServerLinkCode,
    gameInstanceId,
    eventProperties,
    wasmJoinId,
    joinData,
    eventContext,
    source,
    onOpened,
    showedMaturityRating,
  }: TOpenPlayOnWebParams,
  pageContext: TPlayButtonPageContext,
  { skipPlayabilityFetch = false }: { skipPlayabilityFetch?: boolean } = {},
): {
  playOnWeb: () => void;
  playableUxTreatmentModal: React.ReactNode;
  reportImpression: () => void;
} => {
  const doGameLaunch = useCallback(() => {
    openPlayOnWeb({
      placeId,
      rootPlaceId,
      universeId,
      privateServerLinkCode,
      gameInstanceId,
      eventProperties,
      wasmJoinId,
      joinData,
      eventContext,
      source,
      onOpened,
      showedMaturityRating,
    });
  }, [
    placeId,
    rootPlaceId,
    universeId,
    privateServerLinkCode,
    gameInstanceId,
    eventProperties,
    wasmJoinId,
    joinData,
    eventContext,
    source,
    onOpened,
    showedMaturityRating,
  ]);

  const { doGameLaunchWithPlayableUxTreatment, playableUxTreatmentModal } =
    useLaunchGameWithPlayableUxTreatment(
      universeId,
      doGameLaunch,
      pageContext,
      skipPlayabilityFetch,
    );

  const reportImpression = useCallback(() => {
    firePlayOnWebImpressionCounter(source);
  }, [source]);

  return {
    playOnWeb: doGameLaunchWithPlayableUxTreatment,
    playableUxTreatmentModal,
    reportImpression,
  };
};

export default usePlayOnWeb;
