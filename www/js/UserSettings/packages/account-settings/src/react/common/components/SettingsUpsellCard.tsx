import React from "react";
import { Button, Card } from "@rbx/foundation-ui";

export type SettingsUpsellCardAction = {
  /** Translated. */
  readonly label: string;
  readonly onClick: () => void;
  readonly isDisabled?: boolean;
  /** Emphasis for the action the card leads with. Defaults to Standard. */
  readonly variant?: "Emphasis" | "Standard";
};

export type SettingsUpsellCardProps = {
  /** Translated. */
  title: string;
  /** Translated. */
  description?: string | null;
  /** Full-width buttons, in order. */
  actions: readonly SettingsUpsellCardAction[];
  /** Small print under the buttons, e.g. who processes an age check. Translated. */
  disclaimer?: string | null;
};

/**
 * The settings redesign's upsell: a filled card with a title, copy, a stack of full-width buttons
 * and optional small print, e.g. the age check upsell under Account info.
 *
 * Foundation's Card title truncates to one line, so the title is rendered as content instead.
 */
const SettingsUpsellCard = ({
  title,
  description,
  actions,
  disclaimer,
}: SettingsUpsellCardProps): React.JSX.Element => (
  <Card variant="Emphasis" density="Compact">
    {/* Card doesn't space its children, so the stack does. */}
    <div className="flex flex-col gap-medium" data-testid="settings-upsell-card">
      <div className="flex flex-col gap-xxsmall">
        <h3 className="text-title-medium content-emphasis">{title}</h3>
        {description && <p className="text-body-medium content-default">{description}</p>}
      </div>
      {actions.length > 0 && (
        <div className="flex flex-col gap-small">
          {actions.map(action => (
            <Button
              key={action.label}
              variant={action.variant ?? "Standard"}
              size="Small"
              className="width-full"
              isDisabled={action.isDisabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
      {disclaimer && (
        <p className="text-body-small content-default text-align-x-center">{disclaimer}</p>
      )}
    </div>
  </Card>
);

export default SettingsUpsellCard;
