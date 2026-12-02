import { useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  Icon,
  IconButton,
  Menu,
  MenuItem,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@rbx/foundation-ui";
import { openAccountSettings } from "@rbx/account-settings-entry-points";
import { useTranslations } from "@rbx/www-common/i18n";
import { STORE_SURFACE_KEY } from "./personalizedRecommendationsConstants";

// The page `openAccountSettings` opens today, for new tab and new window opens only.
const ACCOUNT_SETTINGS_URL = "/my/account#!/personalized-recommendations";

/**
 * Header menu that opens the Personalized recommendations settings (EU DSA Article 38). Only
 * `GamePassesPersonalizedRecommendationsMenu` renders it today, gating it and portaling it into the
 * server-rendered Game Passes header. It's kept separate so a React passes header can render it
 * directly after GameStoreV2.
 */
const PersonalizedRecommendationsMenu = () => {
  const [open, setOpen] = useState(false);
  const translate = useTranslations("Feature.AccountSettings");
  const label = translate(
    "Heading.Tab.PersonalizedRecommendations",
    undefined,
    "Personalized recommendations",
  );

  const openSettings = () => {
    setOpen(false);
    openAccountSettings({ surfaceKey: STORE_SURFACE_KEY });
  };

  const onItemClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      // Modified clicks open a new tab or window, and the browser follows the link. The menu stays
      // open because unmounting the link mid-click can stop some browsers from following it.
      return;
    }
    // Plain clicks go through the package, so its presentation (and later the flyout) applies.
    event.preventDefault();
    openSettings();
  };

  // Links activate on Enter only, so handle Space like other menu items.
  const onItemKeyDown = (event: KeyboardEvent<HTMLAnchorElement>) => {
    if (event.key !== " ") {
      return;
    }
    event.preventDefault();
    openSettings();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <IconButton
          // The button is taller than the header's text line. The negative margin keeps it from
          // stretching the header and lines the icon up with the heading text.
          className="bg-none shrink-0 margin-y-[-4px]"
          icon="icon-regular-three-dots-horizontal"
          ariaLabel={label}
          variant="Utility"
          size="Small"
        />
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" ariaLabel={label}>
        <Menu
          size="Medium"
          className="max-width-[calc(var(--radix-popover-content-available-width)-2rem)]"
        >
          <MenuItem
            asChild
            value="personalized-recommendations"
            title={label}
            leading={<Icon name="icon-regular-gear" />}
          >
            <a
              href={ACCOUNT_SETTINGS_URL}
              aria-label={label}
              className="no-underline"
              onClick={onItemClick}
              onKeyDown={onItemKeyDown}
            />
          </MenuItem>
        </Menu>
      </PopoverContent>
    </Popover>
  );
};

export default PersonalizedRecommendationsMenu;
