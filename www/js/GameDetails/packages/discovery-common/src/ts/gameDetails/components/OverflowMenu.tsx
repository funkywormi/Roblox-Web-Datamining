import { useEffect, useRef, useState } from "react";
import {
  Icon,
  Menu,
  MenuItem,
  MenuSection,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@rbx/foundation-ui";
import { useTranslations } from "@rbx/www-common/i18n";
import { firePlayOnWebImpressionCounter } from "@rbx/game-play-button";

// Note: some of the adhoc styling below is to match the other buttons like "Favorite" and "Notify".
// When the EDP page is redesigned, this styling can/should be removed.

export default function OverflowMenu({
  universeId,
  onPlayOnWeb,
}: {
  universeId: string;
  onPlayOnWeb: () => void;
}) {
  const labelId = "game-overflow-menu-label";
  const t = useTranslations("Feature.ExperienceDetails");
  // TODO: forgot to submit translations for the "Other" label/text, so instead reusing this exsiting translation key.
  // This namesapce is already loaded by the GameDetails component.
  const tTemp = useTranslations("Feature.NotApproved");
  const [open, setOpen] = useState(false);

  const hasFiredCounter = useRef(false);
  useEffect(() => {
    hasFiredCounter.current = false;
  }, [universeId]);
  useEffect(() => {
    if (!open || hasFiredCounter.current) {
      return;
    }
    hasFiredCounter.current = true;
    firePlayOnWebImpressionCounter("playOnWebOverflowMenu");
  }, [open]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="flex flex-col gap-xsmall grow-0 shrink-0 basis-auto items-center justify-center bg-none padding-none stroke-none select-none">
        {open ? (
          <Icon
            name="icon-filled-circle-three-dots-horizontal"
            className="content-emphasis"
            size="XLarge"
          />
        ) : (
          <Icon
            name="icon-regular-circle-three-dots-horizontal"
            className="content-muted hover:icon-filled-circle-three-dots-horizontal hover:content-emphasis"
            size="XLarge"
          />
        )}
        <span id={labelId} className="[font-size:12px]">
          {tTemp("Label.AbuseType.Other")}
        </span>
      </PopoverTrigger>
      <PopoverContent aria-labelledby={labelId} align="start">
        <Menu>
          <MenuSection>
            <MenuItem
              value="play-on-web"
              leading={<Icon name="icon-regular-circle-play" />}
              title={t("PlayButtonText.PlayOnWeb")}
              onSelect={() => {
                onPlayOnWeb();
                setOpen(false);
              }}
            />
          </MenuSection>
        </Menu>
      </PopoverContent>
    </Popover>
  );
}
