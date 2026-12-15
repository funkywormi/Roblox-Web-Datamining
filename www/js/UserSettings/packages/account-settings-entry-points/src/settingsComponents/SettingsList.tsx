import type { JSX, ReactNode } from "react";

export type SettingsListProps = {
  /** Rows, e.g. `SettingsRow`s. A row with nothing to show must render `null`, not a wrapper. */
  children: ReactNode;
};

/**
 * A bordered, rounded list of rows (each a `listitem`, as `SettingsRow` is). Every row after the first
 * gets a divider above it, from CSS, so rows that render `null` (hidden by policy, or with no copy) leave no stray divider.
 */
export const SettingsList = ({ children }: SettingsListProps): JSX.Element => (
  <div
    role="list"
    className="flex flex-col clip radius-large stroke-standard stroke-default [&>*+*]:[border-top:var(--stroke-standard)_solid_var(--color-stroke-default)]"
  >
    {children}
  </div>
);
