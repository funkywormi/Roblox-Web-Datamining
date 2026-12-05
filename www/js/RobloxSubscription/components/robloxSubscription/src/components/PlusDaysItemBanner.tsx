import { useTranslation } from "@rbx/core-scripts/react";
import { Banner, Icon } from "@rbx/foundation-ui";
import { Thumbnail2d } from "@rbx/thumbnail-common";
import { useEffect, useRef } from "react";

import { Event } from "../utils/eventsCounter";
import { navigateToGiftItemAvatarEditor } from "../utils/giftItemNavigation";
import { publishMetric } from "../utils/publishMetric";

import type { FC, KeyboardEvent } from "react";

export type PlusDaysItemBannerProps = {
  assetId: number;
  /** The item's catalog name. A generic title stands in without one. */
  name: string | undefined;
  isClaimed: boolean;
  isClaiming: boolean;
  onClaim: () => void;
};

/** A Plus Days daily item for a paid Plus subscriber. Selecting it claims the item, then equips it once claimed. */
const PlusDaysItemBanner: FC<PlusDaysItemBannerProps> = ({
  assetId,
  name,
  isClaimed,
  isClaiming,
  onClaim,
}) => {
  const { translate } = useTranslation();

  const hasFiredImpression = useRef(false);
  useEffect(() => {
    if (hasFiredImpression.current) {
      return;
    }
    hasFiredImpression.current = true;
    publishMetric(Event.PLUS_DAYS_ITEM_SHOWN);
  }, []);

  const select = () => {
    if (isClaimed) {
      publishMetric(Event.PLUS_DAYS_ITEM_EQUIP_CLICK);
      navigateToGiftItemAvatarEditor().catch(() => undefined);
      return;
    }
    if (isClaiming) {
      return;
    }
    publishMetric(Event.PLUS_DAYS_ITEM_CLAIM_CLICK);
    onClaim();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select();
    }
  };

  const title =
    name ?? translate("Description.PlusDaysItemTitle", undefined, "Today's Plus Days item");
  return (
    <Banner
      aria-disabled={isClaiming}
      className="hover:bg-surface-100 [&_div]:max-width-full cursor-pointer"
      density="Default"
      description={
        isClaimed
          ? translate("Description.PlusDaysItemClaimedBody", undefined, "Redeemed. Tap to equip.")
          : translate(
              "Description.PlusDaysItemBody",
              undefined,
              "Free for Plus subscribers. Tap to redeem.",
            )
      }
      leading={
        <span className="bg-shift-300 radius-medium flex size-[48px] shrink-0 items-center justify-center clip">
          <Thumbnail2d
            altName={title}
            containerClassName="size-full"
            format="webp"
            size="150x150"
            targetId={assetId}
            type="Asset"
          />
        </span>
      }
      role="button"
      tabIndex={0}
      title={title}
      trailing={<Icon name="icon-regular-chevron-small-right" />}
      type="Informative"
      onClick={select}
      onKeyDown={onKeyDown}
    />
  );
};

export default PlusDaysItemBanner;
