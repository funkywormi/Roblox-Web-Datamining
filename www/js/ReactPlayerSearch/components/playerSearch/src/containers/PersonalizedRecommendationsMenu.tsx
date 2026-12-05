import { useState } from "react";
import { useTranslations } from "@rbx/www-common/i18n";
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
import { playerSearchConstants } from "../constants/playerSearchConstants";
import { useShowPersonalizedRecommendationsEntryPoint } from "../hooks/useShowPersonalizedRecommendationsEntryPoint";

/**
 * Results header three-dot menu that opens the Personalized recommendations settings. Renders
 * nothing unless the user is eligible for this surface.
 */
const PersonalizedRecommendationsMenu = (): React.JSX.Element | null => {
  const t = useTranslations("Feature.AccountSettings");
  const shouldShow = useShowPersonalizedRecommendationsEntryPoint();
  const [open, setOpen] = useState(false);

  if (!shouldShow) {
    return null;
  }

  const label = t(
    "Heading.Tab.PersonalizedRecommendations",
    undefined,
    "Personalized recommendations",
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <IconButton
          className="bg-none shrink-0"
          icon="icon-regular-three-dots-horizontal"
          ariaLabel={label}
          variant="Utility"
          size="Small"
        />
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" ariaLabel={label}>
        <Menu size="Medium">
          <MenuItem
            value="personalized-recommendations"
            title={label}
            leading={<Icon name="icon-regular-gear" />}
            onSelect={() => {
              setOpen(false);
              openAccountSettings({
                surfaceKey: playerSearchConstants.personalizedRecommendationsSurfaceKey,
              });
            }}
          />
        </Menu>
      </PopoverContent>
    </Popover>
  );
};

export default PersonalizedRecommendationsMenu;
