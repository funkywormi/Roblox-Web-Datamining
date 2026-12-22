import React from "react";
import { Icon } from "@rbx/foundation-ui";
import type { TranslateFunction } from "@rbx/core-scripts/legacy/react-utilities";
import FavoritesStats from "./FavoritesStats";

const getTooltip = (
  isFavorited: boolean,
  isSaveRenameEnabled: boolean,
  translate: TranslateFunction,
): string => {
  if (isSaveRenameEnabled) {
    return isFavorited ? translate("Action.RemoveFromSaved") : translate("Action.Save");
  }
  return isFavorited ? translate("ActionRemoveFromFavorites") : translate("ActionAddToFavorites");
};

export function FavoritesButton({
  showFavoriteCount,
  isFavorited,
  favoriteCount,
  onFavoriteChange,
  isSaveRenameEnabled,
  translate,
}: {
  showFavoriteCount: boolean;
  isFavorited: boolean;
  favoriteCount: number | undefined;
  onFavoriteChange: () => void;
  isSaveRenameEnabled: boolean;
  translate: TranslateFunction;
}): JSX.Element {
  return (
    <li className="favorite-button-container">
      <div
        className="tooltip-container"
        title={getTooltip(isFavorited, isSaveRenameEnabled, translate)}
      >
        {/* eslint-disable-next-line jsx-a11y/anchor-is-valid, jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
        <a id="toggle-favorite" onClick={onFavoriteChange}>
          {showFavoriteCount && <FavoritesStats favoriteCount={favoriteCount} />}
          {isSaveRenameEnabled ? (
            <Icon
              name={isFavorited ? "icon-filled-bookmark" : "icon-regular-bookmark"}
              size="Medium"
            />
          ) : (
            <div id="favorite-icon" className={`icon-favorite ${isFavorited ? "favorited" : ""}`} />
          )}
        </a>
      </div>
    </li>
  );
}

export default FavoritesButton;
