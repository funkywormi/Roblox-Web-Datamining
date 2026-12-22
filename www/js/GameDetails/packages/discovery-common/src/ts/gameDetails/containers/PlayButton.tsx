import React, { type ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import { resolveAppDownload, type ResolvedAppDownload } from "@rbx/app-download";
import { InstallInstructionsWithTranslation } from "@rbx/app-download/InstallInstructions";
import TokenizedDownloadButton from "@rbx/app-download/TokenizedDownloadButton";
import { window as browserWindow } from "@rbx/core-lib/browser";
import { TranslationProvider, useTranslation } from "@rbx/core-scripts/react";
import { Loading } from "@rbx/core-ui";
import {
  usePlayabilityStatus,
  DefaultPlayButton,
  ContextualMessage,
  PlayabilityStatus,
} from "@rbx/game-play-button";
import { EventContext } from "@rbx/unified-logging";
import { applyAppRunningCheck } from "@rbx/www-common/install-status";
import metadataConstants from "../constants/metadataConstants";
import eventStreamConstants, {
  EventStreamMetadata,
  SessionInfoType,
} from "../../common/constants/eventStreamConstants";
import { ANALYTICS_DATA_KEY_SUFFIX } from "../../common/constants/analyticsConstants";
import usePageReferralTracker from "../../common/hooks/usePageReferralTracker";
import {
  mergeEventParamsWithAnalyticsData,
  filterAnalyticsDataQueryParams,
} from "../../common/utils/analyticsDataUtils";
import { parseQueryString } from "../../common/utils/parsingUtils";
import useGetAppPolicyData from "../../common/hooks/useGetAppPolicyData";
import usePlaceIdOverride from "../../common/hooks/usePlaceIdOverride";
import { PageContext } from "../../common/types/pageContext";
import getExperienceAffiliateReferralUrlParams from "../../common/utils/getExperienceAffiliateReferralUrlParams";
import { ExperienceNoticeType } from "../constants/experienceNoticeConstants";
import { usePlayOnWebVariant } from "../hooks/usePlayOnWebVariant";
import usePlayButtonDownloadCtaExperiment from "../hooks/usePlayButtonDownloadCtaExperiment";
import useGameDetailsForUniverseId from "../hooks/useGameDetailsForUniverseId";
import isUnauthenticatedSupportedCrawler from "../utils/isUnauthenticatedSupportedCrawler";
import OverflowMenu from "../components/OverflowMenu";

type TPlayButtonProps = {
  attributionId: string;
  overflowMenuContainerPortal: HTMLElement | null;
  hasShownCompleteIarcRating?: boolean;
};

const renderInstallInstructions = (download: ResolvedAppDownload): ReactNode => (
  <InstallInstructionsWithTranslation downloadLink={download.link} />
);

function PlayButtonContents({
  attributionId,
  overflowMenuContainerPortal,
  hasShownCompleteIarcRating,
}: TPlayButtonProps): JSX.Element {
  const { translate } = useTranslation();
  const {
    universeId = "",
    rootPlaceId = "",
    privateServerLinkCode = "",
    gameInstanceId = "",
  } = metadataConstants.metadataData() || {};
  const isCrawler = isUnauthenticatedSupportedCrawler();
  const fetchedPlayability = usePlayabilityStatus(universeId, !isCrawler);
  const {
    playabilityStatus,
    refetchPlayabilityData,
    unplayableDisplayText,
    demoModeAvailable,
    privatePlaytestInfo,
  } = isCrawler
    ? {
        ...fetchedPlayability,
        playabilityStatus: PlayabilityStatus.Playable,
        unplayableDisplayText: undefined,
        demoModeAvailable: undefined,
        privatePlaytestInfo: undefined,
      }
    : fetchedPlayability;
  const {
    playOnWebVariant,
    isLoading: isPlayOnWebVariantLoading,
    isInMagicButtonArm,
  } = usePlayOnWebVariant(universeId, !isCrawler);
  // The server's app-running check writes the install prediction only in the MagicButton arm, so
  // it's applied once the arm is known. It's applied once per page and never throws.
  useEffect(() => {
    if (isInMagicButtonArm != null) {
      applyAppRunningCheck({ inArm: isInMagicButtonArm });
    }
  }, [isInMagicButtonArm]);
  const { gameDetails } = useGameDetailsForUniverseId(universeId);
  const { experienceDetailsNoticeType, shouldShowVpcPlayButtonUpsells, isFetchingPolicy } =
    useGetAppPolicyData();
  const { linkCode, linkType } = getExperienceAffiliateReferralUrlParams(
    window.location.toString(),
  );
  const [{ shouldDefaultToDownloadButton, isMarketingCampaignReferred }] = React.useState(() => {
    const queryParams = parseQueryString(window.location.search);
    return {
      shouldDefaultToDownloadButton: queryParams.downloadButtonDefault === "true",
      isMarketingCampaignReferred: queryParams.gsrbx === "1",
    };
  });
  const { referralParams, appsFlyerReferralParams, serverProvidedQueryParams } =
    usePageReferralTracker(
      eventStreamConstants.gameDetailReferral,
      [
        EventStreamMetadata.IsAd,
        EventStreamMetadata.NativeAdData,
        EventStreamMetadata.HeroUnitId,
        EventStreamMetadata.Page,
        EventStreamMetadata.PlaceId,
        EventStreamMetadata.PlaceIdOverride,
        EventStreamMetadata.LaunchData,
        EventStreamMetadata.UniverseId,
        EventStreamMetadata.SortPos,
        EventStreamMetadata.Position,
        EventStreamMetadata.RowOnPage,
        EventStreamMetadata.PositionInRow,
        EventStreamMetadata.GameSetTypeId,
        EventStreamMetadata.GameSetTargetId,
        EventStreamMetadata.SortId,
        EventStreamMetadata.SortSubId,
        EventStreamMetadata.FriendId,
        EventStreamMetadata.NumberOfLoadedTiles,
        EventStreamMetadata.AppliedFilters,
        SessionInfoType.DiscoverPageSessionInfo,
        SessionInfoType.HomePageSessionInfo,
        SessionInfoType.GameSearchSessionInfo,
        SessionInfoType.SearchLandingPageSessionInfo,
        SessionInfoType.SpotlightPageSessionInfo,
        SessionInfoType.PreAuthLandingPageSessionInfo,
      ],
      [
        "privateServerLinkCode",
        "placeId",
        "launchData",
        "gameInstanceId",
        "referralUrl",
        "downloadButtonDefault",
        "gsrbx",
      ],
      {
        [EventStreamMetadata.PlaceId]: rootPlaceId,
        [EventStreamMetadata.UniverseId]: universeId,
        [EventStreamMetadata.ShareLinkType]: linkType,
        [EventStreamMetadata.ShareLinkId]: linkCode,
      },
      undefined,
      undefined,
      {
        queryParamSuffixForServerProvidedKeys: ANALYTICS_DATA_KEY_SUFFIX,
        scrubQueryParameters: !/\/games\/start\/?$/i.test(browserWindow?.location.pathname ?? ""),
      },
    );
  const resolvedDownload = React.useMemo(
    () =>
      resolveAppDownload({
        translate,
      }),
    [translate],
  );
  const isDownloadButtonExperimentEligible =
    playabilityStatus === PlayabilityStatus.GuestProhibited &&
    resolvedDownload?.isDirectDownload === true &&
    !shouldDefaultToDownloadButton;
  const { isDownloadButtonOverrideEnabled, isLoading: isDownloadButtonExperimentLoading } =
    usePlayButtonDownloadCtaExperiment({
      isEligible: isDownloadButtonExperimentEligible,
      isMarketingCampaignReferred,
    });

  // Use placeIdOverride from URL only if it belongs to this EDP's universe
  const { validatedPlaceIdOverride, isResolvingPlaceId } = usePlaceIdOverride(
    referralParams[EventStreamMetadata.PlaceIdOverride],
    universeId,
  );
  const placeId = validatedPlaceIdOverride ? String(validatedPlaceIdOverride) : rootPlaceId;

  const launchData =
    referralParams[EventStreamMetadata.LaunchData] != null &&
    String(referralParams[EventStreamMetadata.LaunchData]).trim() !== ""
      ? String(referralParams[EventStreamMetadata.LaunchData])
      : undefined;

  if (
    isFetchingPolicy ||
    isResolvingPlaceId ||
    isDownloadButtonExperimentLoading ||
    isPlayOnWebVariantLoading
  ) {
    return <Loading />;
  }

  const playButtonBaseEventProperties = {
    [SessionInfoType.DiscoverPageSessionInfo]: referralParams.discoverPageSessionInfo,
    [SessionInfoType.GameSearchSessionInfo]: referralParams.gameSearchSessionInfo,
    [SessionInfoType.HomePageSessionInfo]: referralParams.homePageSessionInfo,
    [SessionInfoType.SpotlightPageSessionInfo]: referralParams.spotlightPageSessionInfo,
    [SessionInfoType.SearchLandingPageSessionInfo]: referralParams.searchLandingPageSessionInfo,
    [SessionInfoType.PreAuthLandingPageSessionInfo]: referralParams.preAuthLandingPageSessionInfo,
    [EventStreamMetadata.AttributionId]: attributionId,
    [EventStreamMetadata.Page]: referralParams.page,
    [EventStreamMetadata.SortPos]: referralParams.sortPos,
    [EventStreamMetadata.Position]: referralParams.position,
    [EventStreamMetadata.IsAd]: referralParams.isAd,
    [EventStreamMetadata.GameSetTypeId]: referralParams.gameSetTypeId,
    [EventStreamMetadata.SortId]: referralParams.sortId,
    [EventStreamMetadata.SortSubId]: referralParams.sortSubId,
    [EventStreamMetadata.UniverseId]: universeId,
    [EventStreamMetadata.AppliedFilters]: referralParams.appliedFilters,
    [EventStreamMetadata.HeroUnitId]: referralParams.heroUnitId,
    [EventStreamMetadata.PlayContext]: PageContext.GameDetailPage,
    [EventStreamMetadata.LaunchData]: launchData,
    [EventStreamMetadata.PlaceId]: placeId,
    [EventStreamMetadata.PlaceIdOverride]: validatedPlaceIdOverride ?? undefined,
  };
  const playButtonEventProperties = mergeEventParamsWithAnalyticsData(
    playButtonBaseEventProperties,
    filterAnalyticsDataQueryParams(serverProvidedQueryParams),
  );
  const playabilityStatusCtaOverrides = {
    [PlayabilityStatus.GuestProhibited]:
      (shouldDefaultToDownloadButton || isDownloadButtonOverrideEnabled) &&
      resolvedDownload?.isDirectDownload ? (
        <TokenizedDownloadButton
          variant="Emphasis"
          size="Large"
          className="game-details-download-button width-full"
          download={resolvedDownload}
          renderInstallInstructions={renderInstallInstructions}
          text={translate("Action.Download")}
        />
      ) : undefined,
  };
  const creatorId = gameDetails?.creator.type === "User" ? gameDetails.creator.id : undefined;

  return (
    <React.Fragment>
      <DefaultPlayButton
        placeId={placeId}
        rootPlaceId={rootPlaceId}
        universeId={universeId}
        privateServerLinkCode={privateServerLinkCode}
        gameInstanceId={gameInstanceId}
        refetchPlayabilityStatus={refetchPlayabilityData}
        skipPlayabilityFetch={isCrawler}
        playabilityStatus={playabilityStatus}
        demoModeAvailable={demoModeAvailable}
        privatePlaytestInfo={privatePlaytestInfo}
        creatorId={creatorId}
        hideButtonText={false}
        disableLoadingState={isCrawler}
        eventProperties={playButtonEventProperties}
        appsFlyerReferralProperties={appsFlyerReferralParams}
        shouldShowVpcPlayButtonUpsells={shouldShowVpcPlayButtonUpsells}
        playabilityStatusCtaOverrides={playabilityStatusCtaOverrides}
        pageContext={EventContext.GameDetail}
        playOnWebVariant={playOnWebVariant}
        renderOverflowMenu={props =>
          overflowMenuContainerPortal == null
            ? null
            : createPortal(<OverflowMenu {...props} />, overflowMenuContainerPortal)
        }
        hasShownCompleteIarcRating={hasShownCompleteIarcRating}
      />
      <ContextualMessage
        playabilityStatus={playabilityStatus}
        shouldShowVpcPlayButtonUpsells={shouldShowVpcPlayButtonUpsells}
        shouldShowNoticeAgreementIfPlayable={
          experienceDetailsNoticeType === ExperienceNoticeType.InExperiencePurchase
        }
        unplayableDisplayText={unplayableDisplayText}
        contextualMessageClassName="play-button-contextual-message"
        analyticsConfig={{
          universeId,
          pageContext: EventContext.GameDetail,
          attributionId,
        }}
      />
    </React.Fragment>
  );
}

export default function PlayButton(props: TPlayButtonProps): JSX.Element {
  return (
    <TranslationProvider config={["Feature.DownloadLanding"]}>
      <PlayButtonContents {...props} />
    </TranslationProvider>
  );
}
