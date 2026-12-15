import React from "react";
import ClassNames from "classnames";
import { Radio, RadioGroup } from "@rbx/foundation-ui";

export type TRadioSettingCardOption = {
  id: string;
  label: string;
  value: string;
  hint?: string;
  isDisabled?: boolean;
};

type RadioSettingCardProps = {
  options: TRadioSettingCardOption[];
  value: string | undefined;
  onValueChange: (value: string) => void;
  title?: string;
  description?: string | React.JSX.Element;
  className?: string;
  id?: string;
  children?: React.ReactNode;
};

// Props-only so other surfaces can reuse it.
const RadioSettingCard = ({
  options,
  value,
  onValueChange,
  title,
  description,
  className,
  id,
  children,
}: RadioSettingCardProps): React.JSX.Element => {
  const cardClassName = className
    ?.split(/\s+/)
    .filter(name => name !== "section-content")
    .join(" ");
  return (
    <div
      className={ClassNames(
        "radio-buttons-group",
        "flex flex-col gap-small margin-bottom-medium",
        cardClassName,
      )}
      data-testid="radio-buttons-group"
      id={id}
    >
      {(Boolean(title) || Boolean(description)) && (
        <div className="flex flex-col">
          {title && (
            <h4 className="radio-buttons-header text-title-medium content-emphasis padding-top-none padding-bottom-xsmall margin-none">
              {title}
            </h4>
          )}
          {description && (
            <div className="radio-button-description text-body-medium content-default">
              {description}
            </div>
          )}
        </div>
      )}
      <RadioGroup
        className="padding-xlarge radius-large stroke-standard stroke-default"
        size="Medium"
        placement="End"
        value={value}
        onValueChange={onValueChange}
      >
        {options.map(option => (
          <Radio
            key={option.id}
            data-testid={option.id}
            label={option.label}
            value={option.value}
            hint={option.hint === "" ? undefined : option.hint}
            isDisabled={option.isDisabled ?? false}
          />
        ))}
      </RadioGroup>
      {children}
    </div>
  );
};

RadioSettingCard.defaultProps = {
  title: undefined,
  description: undefined,
  className: "",
  id: undefined,
  children: undefined,
};

export default RadioSettingCard;
