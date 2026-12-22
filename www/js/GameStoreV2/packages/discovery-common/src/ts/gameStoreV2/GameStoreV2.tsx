import type React from "react";
import {
  ProductType,
  type ExperienceStoreItem,
  type ExperienceStoreSection,
} from "@rbx/client-experience-store-api/v1";
import { Loading } from "@rbx/core-ui";
import { useTranslations } from "@rbx/www-common/i18n";
import gameStoreV2Constants from "./constants";
import useGameDetailsForUniverseId from "../gameDetails/hooks/useGameDetailsForUniverseId";
import { useShouldShowStorePersonalizedRecommendations } from "../gameStore/personalizedRecommendations/hooks/useShouldShowStorePersonalizedRecommendations";
import StoreSection, { StoreSectionShell } from "./components/StoreSection";
import { useExperienceStore } from "./hooks/useExperienceStore";

const { gamePass: gamePassKeys, commonMessages: commonMessageKeys } =
  gameStoreV2Constants.translationKeys;

const knownProductTypes = Object.values(ProductType);

// A known type, and for a pass, the product id it buys with.
const isSellable = (item: ExperienceStoreItem): boolean =>
  knownProductTypes.includes(item.productType) &&
  (item.productType !== ProductType.GamePass || Boolean(item.productId));

/** Drops items this client can't sell, then any section left empty. */
const getSellableSections = (sections: ExperienceStoreSection[]): ExperienceStoreSection[] =>
  sections
    .map(section => ({ ...section, items: section.items.filter(isSellable) }))
    .filter(section => section.items.length > 0);

type TGameStoreV2Props = {
  universeId: number;
};

/** The ranked store. Expects the page's QueryClientProvider above it. */
const GameStoreV2 = ({ universeId }: TGameStoreV2Props): React.JSX.Element | null => {
  const translateMessages = useTranslations("CommonUI.Messages");
  const translateGamePass = useTranslations("Feature.GamePass");
  const { data: store, isError: storeHasError } = useExperienceStore(universeId);
  // The seller for every item is the experience's creator.
  const { gameDetails, hasError: gameDetailsHasError } = useGameDetailsForUniverseId(
    String(universeId),
  );
  const showPersonalizedRecommendationsMenu = useShouldShowStorePersonalizedRecommendations();

  const sections = store === undefined ? undefined : getSellableSections(store.sections);
  // Nothing sellable and a type this client sells failed, so this is an outage, not an empty store.
  const storeUnavailable =
    sections?.length === 0 &&
    store?.unavailableProductTypes.some(type => knownProductTypes.includes(type)) === true;

  // Under the Passes header, which keeps the VLOP menu like control's server-rendered one.
  if (storeHasError || gameDetailsHasError || storeUnavailable) {
    return (
      <StoreSectionShell
        id="store-error"
        title={translateGamePass(gamePassKeys.HeadingPassesForThisGame, undefined, "Passes")}
        showPersonalizedRecommendationsMenu={showPersonalizedRecommendationsMenu}
      >
        <p className="section-content-off">
          {translateMessages(
            commonMessageKeys.ResponseUnexpectedError,
            undefined,
            "An unexpected error occurred. Please try again later.",
          )}
        </p>
      </StoreSectionShell>
    );
  }

  if (sections === undefined || gameDetails === undefined) {
    return <Loading />;
  }

  // No passes or products. Shows the legacy store's empty Passes section, since the tab is always there.
  if (sections.length === 0) {
    return (
      <StoreSectionShell
        id="empty-passes"
        title={translateGamePass(gamePassKeys.HeadingPassesForThisGame, undefined, "Passes")}
        showPersonalizedRecommendationsMenu={showPersonalizedRecommendationsMenu}
      >
        <p className="section-content-off">
          {translateGamePass(gamePassKeys.LabelNoPasses, undefined, "No passes available.")}
        </p>
      </StoreSectionShell>
    );
  }

  return (
    <div className="game-store-v2">
      {sections.map(section => (
        <StoreSection
          key={section.id}
          section={section}
          universeId={universeId}
          seller={gameDetails.creator}
          showPersonalizedRecommendationsMenu={showPersonalizedRecommendationsMenu}
        />
      ))}
    </div>
  );
};

export default GameStoreV2;
