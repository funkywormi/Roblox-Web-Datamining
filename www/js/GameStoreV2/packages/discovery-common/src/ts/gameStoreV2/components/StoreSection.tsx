import type React from "react";
import type { ExperienceStoreSection } from "@rbx/client-experience-store-api/v1";
import PersonalizedRecommendationsMenu from "../../gameStore/personalizedRecommendations/PersonalizedRecommendationsMenu";
import StoreItemCard, { TStoreSeller } from "./StoreItemCard";

type TStoreSectionShellProps = {
  id: string;
  title: string;
  showPersonalizedRecommendationsMenu: boolean;
  children: React.ReactNode;
};

/**
 * The legacy store's section markup, which its CSS and the purchase E2E tests select on. The header
 * gets the VLOP menu when the user is eligible, like control's Game Passes header.
 */
export const StoreSectionShell = ({
  id,
  title,
  showPersonalizedRecommendationsMenu,
  children,
}: TStoreSectionShellProps): React.JSX.Element => {
  const titleId = `game-store-v2-section-${id}`;
  return (
    <section className="container-list game-dev-store game-passes" aria-labelledby={titleId}>
      <div className="container-header">
        <h2 id={titleId}>{title}</h2>
        {showPersonalizedRecommendationsMenu && (
          <div className="pull-right flex">
            <PersonalizedRecommendationsMenu />
          </div>
        )}
      </div>
      {children}
    </section>
  );
};

type TStoreSectionProps = {
  section: ExperienceStoreSection;
  universeId: number;
  seller: TStoreSeller;
  showPersonalizedRecommendationsMenu: boolean;
};

/** One ranked rail. Every rail is ranked per user, so each header gets the VLOP menu. */
const StoreSection = ({
  section,
  universeId,
  seller,
  showPersonalizedRecommendationsMenu,
}: TStoreSectionProps): React.JSX.Element => {
  return (
    <StoreSectionShell
      id={section.id}
      title={section.title}
      showPersonalizedRecommendationsMenu={showPersonalizedRecommendationsMenu}
    >
      <ul className="hlist store-cards">
        {section.items.map(item => (
          <StoreItemCard
            key={`${item.productType}-${item.id}`}
            item={item}
            universeId={universeId}
            seller={seller}
          />
        ))}
      </ul>
    </StoreSectionShell>
  );
};

export default StoreSection;
