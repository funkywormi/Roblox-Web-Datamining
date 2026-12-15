import { useState, type KeyboardEvent, type MouseEvent } from "react";
import classNames from "classnames";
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

// The page `openAccountSettings` opens today, for new tab and new window opens only.
const ACCOUNT_SETTINGS_URL = "/my/account#!/personalized-recommendations";

export type PersonalizedRecommendationsMenuProps = {
  /** Surface key from the VLOP Surface Keys list, e.g. `Marketplace_Home`. */
  surfaceKey: string;
  /**
   * The surface's AMP gate. The menu renders nothing unless this is `true`, so a surface whose
   * gate is still loading, failed, or off never shows an entrypoint.
   */
  show: boolean;
  /** Layout classes for the trigger, so the caller can place it without a wrapper element. */
  className?: string;
};

function PersonalizedRecommendationsMenuContent({
  surfaceKey,
  className,
}: Omit<PersonalizedRecommendationsMenuProps, "show">) {
  const [open, setOpen] = useState(false);
  const translate = useTranslations("Feature.AccountSettings");

  const label = translate(
    "Heading.Tab.PersonalizedRecommendations",
    undefined,
    "Personalized recommendations",
  );

  const openSettings = () => {
    setOpen(false);
    openAccountSettings({ surfaceKey });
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
          className={classNames("bg-none shrink-0", className)}
          icon="icon-regular-three-dots-horizontal"
          ariaLabel={label}
          variant="Utility"
          size="Small"
        />
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" collisionPadding={12} ariaLabel={label}>
        <Menu size="Medium">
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
}

/**
 * Three-dot menu that opens the Personalized recommendations settings (EU DSA Article 38). Place
 * it in the header of a surface that shows personalized recommendations. The host entry must
 * provide the `Feature.AccountSettings` namespace through its translation provider; while `show` is
 * false nothing renders and no provider is needed.
 */
export function PersonalizedRecommendationsMenu({
  show,
  ...props
}: PersonalizedRecommendationsMenuProps) {
  if (!show) {
    return null;
  }

  return <PersonalizedRecommendationsMenuContent {...props} />;
}
