import { Fragment, type JSX, type ReactNode } from "react";
import { Badge, Button, IconButton, type TIconButtonProps } from "@rbx/foundation-ui";
import { SettingsRow, settingsRowIds } from "./SettingsRow";

export type SettingsInfoRowBadge = {
  /** Unique among the row's badges. Defaults to `label`, so set it when two labels could match. */
  readonly id?: string;
  /** Translated, e.g. "Verified". */
  readonly label: string;
};

export type SettingsInfoRowAction = {
  /** Unique among the row's actions. Defaults to `label`, so set it when two labels could match. */
  readonly id?: string;
  /** Translated. With an icon it's the button's accessible name, e.g. "Edit". */
  readonly label: string;
  readonly onClick: () => void;
  /** Shows the action as an icon button, e.g. the pencil to edit a value. */
  readonly icon?: TIconButtonProps["icon"];
  /** A text action's button, e.g. Emphasis for "Verify". Defaults to Standard. */
  readonly variant?: "Emphasis" | "Standard";
  readonly isDisabled?: boolean;
};

export type SettingsInfoRowProps = {
  /** The row's label, like `DisplayText.label`. */
  label: string;
  /** The current value, e.g. the email address, or "None". */
  value: string;
  /** Wrapping copy under the value, e.g. previous usernames. See `SettingsRow`. */
  description?: ReactNode;
  /** Status badges, e.g. "Verified" or "Pending". */
  badges?: readonly SettingsInfoRowBadge[];
  /**
   * Where the badges go: before the actions at the row's end, or beside the label when the row
   * has text actions there, e.g. a pending email's "Verify". Defaults to Trailing.
   */
  badgePosition?: "Trailing" | "Label";
  /** Buttons at the row's end, e.g. edit, or "Verify" and edit for a pending email. */
  actions?: readonly SettingsInfoRowAction[];
  /** See `SettingsRow`. */
  idPrefix: string;
};

/**
 * A `SettingsRow` showing an account detail with its status and actions, e.g. Name or Email.
 * Its actions are described by the row's label, so an icon button labelled "Edit" is announced
 * with what it edits.
 */
export const SettingsInfoRow = ({
  label,
  value,
  description,
  badges = [],
  badgePosition = "Trailing",
  actions = [],
  idPrefix,
}: SettingsInfoRowProps): JSX.Element => {
  const { labelId } = settingsRowIds(idPrefix);

  const badgeElements =
    badges.length > 0 &&
    badges.map(badge => (
      <Badge key={badge.id ?? badge.label} label={badge.label} variant="Neutral" shape="Box" />
    ));

  const actionElements = actions.map(action =>
    action.icon ? (
      <IconButton
        key={action.id ?? action.label}
        icon={action.icon}
        ariaLabel={action.label}
        aria-describedby={labelId}
        variant="Utility"
        size="Small"
        isDisabled={action.isDisabled}
        onClick={action.onClick}
      />
    ) : (
      <Button
        key={action.id ?? action.label}
        aria-describedby={labelId}
        variant={action.variant ?? "Standard"}
        size="Small"
        isDisabled={action.isDisabled}
        onClick={action.onClick}
      >
        {action.label}
      </Button>
    ),
  );

  const trailingBadges = badgePosition === "Trailing" && badgeElements;

  return (
    <SettingsRow
      idPrefix={idPrefix}
      label={label}
      labelAccessory={badgePosition === "Label" && badgeElements}
      value={value}
      description={description}
      trailing={
        (trailingBadges || actions.length > 0) && (
          <Fragment>
            {trailingBadges}
            {actionElements}
          </Fragment>
        )
      }
    />
  );
};
