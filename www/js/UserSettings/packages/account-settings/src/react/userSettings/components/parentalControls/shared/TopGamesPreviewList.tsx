import { useTranslation } from "react-utilities";
import {
  Thumbnail2d,
  ThumbnailTypes,
  ThumbnailFormat,
  ThumbnailGameIconSize,
} from "roblox-thumbnails";
import { List, ListItem, ListItemTrailingIcon, ProgressCircle } from "@rbx/foundation-ui";
import PreviewCardDescription from "../../../../common/components/PreviewCardDescription";
import commonTranslationConstants from "../../../constants/contentConstants/commonTranslationConstants";
import parentalControlsTranslationConstants from "../../../constants/contentConstants/parentalControlsTranslationConstants";
import screentimeUtils from "../../../utils/parentalControls/screentime/screentimeUtils";
import { TGameData } from "../parentDashboard/GameTile";

export const topGamesPreviewCount = 3;

// Content for top-games preview card
export const TopGamesPreviewList = ({
  games,
  isLoading,
  isError = false,
  onSelectGame,
}: {
  games: TGameData[];
  isLoading: boolean;
  isError?: boolean;
  onSelectGame: (game: TGameData) => void;
}): JSX.Element => {
  const { translate } = useTranslation();

  if (isLoading && games.length === 0) {
    return (
      <div className="flex w-full justify-center padding-y-large">
        <ProgressCircle
          ariaLabel={translate(commonTranslationConstants.loading)}
          size="Small"
          variant="Indeterminate"
        />
      </div>
    );
  }

  if (isError && games.length === 0) {
    return (
      <PreviewCardDescription
        description={translate(parentalControlsTranslationConstants.errorLoadingList)}
      />
    );
  }

  if (games.length === 0) {
    return (
      <PreviewCardDescription
        description={translate(parentalControlsTranslationConstants.topGames.zeroState)}
      />
    );
  }

  const previewGames = games.slice(0, topGamesPreviewCount);

  return (
    <List className="clip radius-large stroke-standard stroke-default">
      {previewGames.map((game, index) => (
        <ListItem
          key={game.universeId}
          isContained={false}
          size="Small"
          divider={index < previewGames.length - 1 ? "Inset" : "None"}
          title={game.name}
          metadata={game.genre_l1}
          description={screentimeUtils.getCompactFormattedTime(
            game.playTimeMinutes ?? 0,
            translate,
          )}
          leading={
            <span className="flex size-1000 radius-medium clip">
              <Thumbnail2d
                type={ThumbnailTypes.gameIcon}
                size={ThumbnailGameIconSize.size256}
                targetId={game.universeId}
                format={ThumbnailFormat.jpeg}
                altName={game.name}
              />
            </span>
          }
          trailing={
            <ListItemTrailingIcon
              name="icon-regular-chevron-large-right"
              className="rtl:[transform:scaleX(-1)]"
            />
          }
          onSelect={() => onSelectGame(game)}
        />
      ))}
    </List>
  );
};

export default TopGamesPreviewList;
