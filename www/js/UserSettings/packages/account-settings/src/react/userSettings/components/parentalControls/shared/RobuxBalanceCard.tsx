import React from "react";
import { useTranslation } from "@rbx/core-scripts/react";
import { formatNumber } from "@rbx/core-scripts/format/number";
import { Icon, ListItem } from "@rbx/foundation-ui";
import { SettingsList } from "@rbx/account-settings-entry-points/settingsComponents";
import PreviewCard from "../../../../common/components/routing/PreviewCard";
import parentalControlsTranslationConstants from "../../../constants/contentConstants/parentalControlsTranslationConstants";

type RobuxBalanceCardProps = {
  // Undefined when the balance read failed; the number renders blank.
  robuxBalance: number | undefined;
  linkText?: string;
  linkPath?: string;
  action?: React.ReactNode;
};

export const RobuxBalanceCard = ({
  robuxBalance,
  linkText,
  linkPath,
  action,
}: RobuxBalanceCardProps): React.JSX.Element => {
  const { translate } = useTranslation();
  const { giftRobux } = parentalControlsTranslationConstants;

  return (
    <PreviewCard title={translate(giftRobux.heading)} linkText={linkText} linkPath={linkPath}>
      <div className="margin-top-medium">
        <SettingsList>
          <ListItem
            isContained={false}
            size="Large"
            divider="None"
            leading={
              <div className="flex items-center justify-center width-1000">
                <Icon name="icon-filled-robux" size="Medium" />
              </div>
            }
            title={robuxBalance === undefined ? "" : formatNumber(robuxBalance)}
            metadata={translate(giftRobux.balanceLabel)}
            trailing={action}
          />
        </SettingsList>
      </div>
    </PreviewCard>
  );
};

export default RobuxBalanceCard;
