import type { JSX } from "react";
import type { WithTranslationsProps } from "@rbx/core-scripts/react";
import { GameSearch } from "@rbx/discovery-common";
import { getIsGameSearchSduiEnabled } from "../common/utils/getIsGameSearchSduiEnabled";
import { useGameSearchResultsIxpWithExposure } from "../common/hooks/useGameSearchResultsIxpWithExposure";
import { useSearchSessionForTab } from "../common/contexts/SearchTabSessionContext";
import { GameSearchResultsContainer } from "./GameSearchResultsContainer";

export default function GameSearchResultsPage(props: WithTranslationsProps): JSX.Element {
  useGameSearchResultsIxpWithExposure();
  const gamesTabSessionId = useSearchSessionForTab("games");
  const isSduiEnabled = getIsGameSearchSduiEnabled();
  return isSduiEnabled ? (
    <GameSearchResultsContainer translate={props.translate} />
  ) : (
    <GameSearch {...props} gamesTabSessionId={gamesTabSessionId} />
  );
}
