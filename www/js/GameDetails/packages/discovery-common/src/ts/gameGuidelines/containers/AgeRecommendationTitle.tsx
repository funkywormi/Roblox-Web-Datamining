import { useEffect, useMemo, useState } from "react";
import { withTranslations, TranslateFunction } from "@rbx/core-scripts/react";
import { useAgeRecommendationDataForUniverseId } from "@rbx/game-play-button";
import gameGuidelinesTranslationsConfig from "../translation.config";
import metadataConstants from "../../gameDetails/constants/metadataConstants";
import gameGuidelinesConstants from "../constants/gameGuidelinesConstants";
import assetTextFilterSettingsService from "../services/assetTextFilterSettingsService";
import ContentMaturityLabel from "../components/ContentMaturityLabel";
import ContentRatingLabel from "../components/ContentRatingLabel";
import { ExperienceGuidelines } from "../types";
import useContentRatingForUniverseId, {
  useIarcAgeRatingPolicy,
} from "../hooks/useContentRatingForUniverseId";

export type AgeRecommendationTitleProps = {
  isDisplayAgeRecommendationDetails: boolean;
  translate: TranslateFunction;
};

export const AgeRecommendationTitle = ({
  isDisplayAgeRecommendationDetails,
  translate,
}: AgeRecommendationTitleProps): JSX.Element | null => {
  const [communicationContainsStrongLanguage, setCommunicationContainsStrongLanguage] =
    useState(false);
  const [isLoadingCommunicationStrongLanguage, setIsLoadingCommunicationStrongLanguage] =
    useState(false);

  const { universeId = "" } = metadataConstants.metadataData() || {};
  const { isIarcAgeRatingEnabled, isLoading: isLoadingIarcPolicy } = useIarcAgeRatingPolicy();
  const { contentRating, isLoading: isLoadingContentRating } = useContentRatingForUniverseId(
    universeId,
    isIarcAgeRatingEnabled,
  );

  const { ageRecommendationData, isLoading: isLoadingAgeRecommendationData } =
    useAgeRecommendationDataForUniverseId(universeId);
  const ageRecommendationDetails = ageRecommendationData?.ageRecommendationDetails;
  const headerDisplayName = ageRecommendationData?.headerDisplayName ?? null;

  useEffect(() => {
    if (!universeId) {
      setIsLoadingCommunicationStrongLanguage(false);
      setCommunicationContainsStrongLanguage(false);
      return;
    }

    setIsLoadingCommunicationStrongLanguage(true);

    assetTextFilterSettingsService
      .getAssetTextFilterSettings(universeId)
      .then(response => {
        setCommunicationContainsStrongLanguage(response?.Profanity === true);
      })
      .catch(() => {
        setCommunicationContainsStrongLanguage(false);
      })
      .finally(() => {
        setIsLoadingCommunicationStrongLanguage(false);
      });
  }, [universeId]);

  const experienceGuidelines = useMemo<ExperienceGuidelines | null>(() => {
    const ageRecommendation = ageRecommendationDetails?.summary.ageRecommendation;
    if (!ageRecommendation) {
      return null;
    }

    let descriptorDisplayNames = ageRecommendationDetails?.descriptorUsages
      ?.map(usage => usage.descriptor.displayName)
      .join(", ");

    /*
      Two special cases when descriptorDisplayNames is null
      1. If the ageRec is All Ages, and there are no descriptors because
         the game doesn't have any, then we should show the suitable
         for everyone text.
      2. If we get an age rec with no descriptors which is an error, we
         still show the age recommendation we have, just without any descriptors.
      */
    if (!descriptorDisplayNames) {
      if (ageRecommendation.minimumAge === 0) {
        descriptorDisplayNames = gameGuidelinesConstants.SuitableForAllAgesText;
      } else {
        descriptorDisplayNames = "";
      }
    }

    return {
      descriptorDisplayNames,
      ageRecommendationBracket:
        ageRecommendation.displayNameWithHeaderShort ?? ageRecommendation.displayName,
    };
  }, [ageRecommendationDetails]);

  const contentContainsStrongLanguage = useMemo(() => {
    return (
      ageRecommendationDetails?.descriptorUsages?.find(
        descriptor => descriptor.name === "strong-language",
      )?.contains === true
    );
  }, [ageRecommendationDetails]);

  const isBusy = isLoadingCommunicationStrongLanguage || isLoadingAgeRecommendationData;

  if (isLoadingIarcPolicy || (isIarcAgeRatingEnabled && isLoadingContentRating)) {
    return null;
  }

  if (isIarcAgeRatingEnabled && contentRating) {
    if (isDisplayAgeRecommendationDetails) {
      return null;
    }

    return (
      <ContentRatingLabel
        title={contentRating.title}
        description={contentRating.description}
        iconContentId={contentRating.iconContentId}
        iconAlt={contentRating.iconAlt}
        iconAspectRatio={contentRating.iconAspectRatio}
      />
    );
  }

  return (
    <div data-testid="content-maturity-label-container">
      <ContentMaturityLabel
        isDisplayAgeRecommendationDetails={isDisplayAgeRecommendationDetails}
        experienceGuidelines={experienceGuidelines}
        isBusy={isBusy}
        headerDisplayName={headerDisplayName}
        communicationContainsStrongLanguage={communicationContainsStrongLanguage}
        contentContainsStrongLanguage={contentContainsStrongLanguage}
        translate={translate}
      />
    </div>
  );
};

export default withTranslations<{ isDisplayAgeRecommendationDetails: boolean }>(
  AgeRecommendationTitle,
  gameGuidelinesTranslationsConfig,
);
