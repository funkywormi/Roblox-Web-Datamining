import type { JSX, ReactNode } from "react";
import { Toggle } from "@rbx/foundation-ui";
import { SettingsRow, settingsRowIds } from "./SettingsRow";

export type SettingsToggleRowProps = {
  /** The setting's label, e.g. `ToggleControl.presentation.label`. */
  label: string;
  /** See `SettingsRow`. */
  description?: ReactNode;
  /** Whether the setting is on, e.g. `ToggleControl.setting.enabled`. */
  isChecked: boolean;
  /**
   * Called with the value the user switched to. The host saves it, e.g. by sending the option of
   * `ToggleControl`'s `on` or `off`, and shows the new value.
   */
  onCheckedChange: (isChecked: boolean) => void;
  /** When the user can't switch it, e.g. the option they'd switch to has required actions. */
  isDisabled?: boolean;
  /** One line saying why the toggle can't be switched. */
  hint?: string | null;
  /** See `SettingsRow`. */
  idPrefix: string;
};

/**
 * A `SettingsRow` with a toggle, labelled and described by the row's own copy.
 *
 * It doesn't save or keep state: the host passes the value in and saves changes. To keep keyboard
 * focus on the toggle, a host should ignore changes while a save is in flight rather than disable
 * it.
 */
export const SettingsToggleRow = ({
  label,
  description,
  isChecked,
  onCheckedChange,
  isDisabled = false,
  hint,
  idPrefix,
}: SettingsToggleRowProps): JSX.Element => {
  const { labelId, descriptionId, hintId } = settingsRowIds(idPrefix);
  // Foundation's Toggle shows its own hint only next to a visible label, so the row shows it.
  const describedBy = [description && descriptionId, hint && hintId].filter(Boolean).join(" ");

  return (
    <SettingsRow
      idPrefix={idPrefix}
      label={label}
      description={description}
      hint={hint}
      trailing={
        <Toggle
          aria-labelledby={labelId}
          aria-describedby={describedBy || undefined}
          isChecked={isChecked}
          isDisabled={isDisabled}
          onCheckedChange={onCheckedChange}
        />
      }
    />
  );
};
