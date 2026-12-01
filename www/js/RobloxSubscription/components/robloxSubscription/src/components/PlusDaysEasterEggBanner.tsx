import { useTranslation } from "@rbx/core-scripts/react";
import { Banner, Icon } from "@rbx/foundation-ui";
import { useFormatter } from "@rbx/www-common/i18n";
import { useEffect, useRef } from "react";

import { Event } from "../utils/eventsCounter";
import { PLUS_DAYS_FREE_UNTIL } from "../utils/plusDaysEasterEgg";
import { publishMetric } from "../utils/publishMetric";

import type { FC, KeyboardEvent } from "react";

export type PlusDaysEasterEggBannerProps = {
  isClaiming: boolean;
  onClaim: () => void;
};

/** The Plus Days easter egg, which unlocks the event for a user it holds back. */
const PlusDaysEasterEggBanner: FC<PlusDaysEasterEggBannerProps> = ({ isClaiming, onClaim }) => {
  const { translate } = useTranslation();
  const format = useFormatter();
  const freeUntil = format.dateTime(PLUS_DAYS_FREE_UNTIL, { month: "short", day: "numeric" });
  // translate returns the fallback as is, so it carries the date itself.
  const description = translate(
    "Description.PlusDaysBannerBody",
    { date: freeUntil },
    `3 new items every day, 24 hours only. Try Plus for free until ${freeUntil} and explore its benefits.`,
  );

  const hasFiredImpression = useRef(false);
  useEffect(() => {
    if (hasFiredImpression.current) {
      return;
    }
    hasFiredImpression.current = true;
    publishMetric(Event.PLUS_DAYS_EASTER_EGG_SHOWN);
  }, []);

  const claim = () => {
    if (isClaiming) {
      return;
    }
    publishMetric(Event.PLUS_DAYS_EASTER_EGG_CLICK);
    onClaim();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      claim();
    }
  };

  return (
    <Banner
      aria-disabled={isClaiming}
      className="hover:bg-surface-100 [&_div]:max-width-full cursor-pointer"
      density="Default"
      description={description}
      leading={
        <span className="bg-shift-300 radius-medium flex size-[48px] items-center justify-center">
          <Icon name="icon-regular-gift-box" size="Medium" />
        </span>
      }
      role="button"
      tabIndex={0}
      title={translate("Description.PlusDaysBannerTitle", undefined, "Plus Days are here")}
      trailing={<Icon name="icon-regular-chevron-small-right" />}
      type="Informative"
      onClick={claim}
      onKeyDown={onKeyDown}
    />
  );
};

export default PlusDaysEasterEggBanner;
