import React from "react";
import { Button } from "react-style-guide";
import { Button as FoundationButton } from "@rbx/foundation-ui";
import { ButtonRowProps, ButtonStyle } from "../types/NotificationTemplateTypes";
import { formatText } from "../utils/labelUtils";
import { getStreamCtaVariant } from "../utils/streamCtaVariant";
import { useStreamCtaTreatment } from "../utils/useStreamCtaExperiment";

const ButtonStyleMapping = {
  [ButtonStyle.Primary]: Button.variants.primary,
  [ButtonStyle.Secondary]: Button.variants.secondary,
  [ButtonStyle.Growth]: Button.variants.growth,
  [ButtonStyle.Alert]: Button.variants.alert,
};

const ButtonRow = ({ buttonList, handleActions }: ButtonRowProps): JSX.Element => {
  const ctaTreatment = useStreamCtaTreatment(
    buttonList.some(button => getStreamCtaVariant(button.buttonVariant, true) !== undefined),
  );
  if (ctaTreatment === undefined) {
    return <div aria-hidden="true" className="button-row-container" />;
  }

  return (
    <div className="button-row-container">
      {buttonList.map((button, index) => {
        const ctaVariant = getStreamCtaVariant(button.buttonVariant, ctaTreatment);
        const className = index === 0 ? "notif-row-left-button" : "notif-row-right-button";
        const onClick = (event: React.MouseEvent): void => {
          event.stopPropagation();
          handleActions?.(button);
        };
        const label = formatText(button.label);
        return ctaVariant === "SoftEmphasis" || ctaVariant === "Standard" ? (
          <FoundationButton
            key={button.label.text}
            size="XSmall"
            variant={ctaVariant}
            className={className}
            onClick={onClick}
          >
            {label}
          </FoundationButton>
        ) : (
          <Button
            key={button.label.text}
            size={Button.sizes.extraSmall}
            variant={
              ButtonStyleMapping[ctaVariant === "Alert" ? ButtonStyle.Alert : button.buttonStyle]
            }
            className={className}
            onClick={onClick}
          >
            {label}
          </Button>
        );
      })}
    </div>
  );
};

export default ButtonRow;
