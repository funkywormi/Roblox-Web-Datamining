import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { document } from "@rbx/core-lib/browser";
import PersonalizedRecommendationsMenu from "./PersonalizedRecommendationsMenu";
import { GAME_PASSES_HEADER_SELECTOR } from "./personalizedRecommendationsConstants";
import { useShouldShowStorePersonalizedRecommendations } from "./hooks/useShouldShowStorePersonalizedRecommendations";

/**
 * Puts the store menu in the game passes header, which game-details-web-subsite renders as HTML.
 * Remove when the store moves to one React bundle.
 */
const GamePassesPersonalizedRecommendationsMenu = () => {
  const shouldShow = useShouldShowStorePersonalizedRecommendations();
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!shouldShow || document == null) {
      return undefined;
    }
    const header = document.querySelector<HTMLElement>(GAME_PASSES_HEADER_SELECTOR);
    if (header == null) {
      return undefined;
    }

    // core-ui pull-right floats it like the header's other right-side controls. flex sizes it to
    // the button without extra inline line spacing.
    const element = document.createElement("div");
    element.className = "pull-right flex";
    header.appendChild(element);
    setSlot(element);
    return () => {
      element.remove();
      setSlot(null);
    };
  }, [shouldShow]);

  if (slot == null) {
    return null;
  }
  return createPortal(<PersonalizedRecommendationsMenu />, slot);
};

export default GamePassesPersonalizedRecommendationsMenu;
