/* eslint-disable no-void */
import React, { useEffect, useState } from "react";
import type { TranslateFunction } from "react-utilities";
import { getQueryParam } from "@rbx/core-scripts/util/url";
import { getRedeemMetadata, getTwentyPercentMoreRobuxStatus } from "@rbx/payments/creditCheckout";
import { getCurrentUser } from "@rbx/www-common/user/client";
import RedeemGiftCard from "./redeemGiftCard";
import { redeemCodeQueryParamKey } from "../constants/redeemGiftCardConstants";

type Props = {
  translate: TranslateFunction;
  intl: { getRobloxLocale: () => string };
};

function RedeemGiftCardWrapper({ translate, intl }: Props) {
  const [pinPlaceholder, setPinPlaceholder] = useState("");
  const [showTwentyPercentMoreRobux, setShowTwentyPercentMoreRobux] = useState(false);

  useEffect(() => {
    async function getPinPlaceholder() {
      const placeholder = getQueryParam(redeemCodeQueryParamKey);
      if (typeof placeholder === "string") {
        setPinPlaceholder(placeholder);
        return;
      }

      if (!getCurrentUser()) {
        return;
      }

      const { data } = (await getRedeemMetadata()) as { data: { pinPlaceholder: string } };
      setPinPlaceholder(data.pinPlaceholder);
    }

    void getPinPlaceholder();
    getTwentyPercentMoreRobuxStatus().then(response => {
      setShowTwentyPercentMoreRobux(response);
    });
  }, []);

  return (
    <div id="redeem-gift-card-container">
      <RedeemGiftCard
        translate={translate}
        intl={intl}
        pinPlaceholder={pinPlaceholder}
        showTwentyPercentMoreRobux={showTwentyPercentMoreRobux}
      />
    </div>
  );
}

export default RedeemGiftCardWrapper;
