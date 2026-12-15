import type { JSX, ReactNode } from "react";

export type SettingsRowProps = {
  /** The row's label, e.g. `DisplayText.label`. */
  label: string;
  /** Content beside the label, e.g. a status badge. */
  labelAccessory?: ReactNode;
  /** One line under the label, cut off with an ellipsis, e.g. the setting's current value. */
  value?: string | null;
  /**
   * Wrapping copy under the label and value, e.g. a translated string or served copy rendered with
   * `FormattedText`.
   */
  description?: ReactNode;
  /**
   * Prefix for the label's and description's element ids, unique on the page. React 17 has no
   * `useId`, so the host provides it, e.g. from the surface key and the setting's id.
   */
  idPrefix: string;
  /** One line on why the row's control can't be used, e.g. `SettingOption.hint`. */
  hint?: string | null;
  /** Content under the row's text, e.g. status badges. */
  supporting?: ReactNode;
  /** Content at the row's end, e.g. a toggle or an edit button. */
  trailing?: ReactNode;
};

/** The element ids a `SettingsRow` gives its text, for labelling and describing its controls. */
export const settingsRowIds = (
  idPrefix: string,
): { labelId: string; descriptionId: string; hintId: string } => ({
  labelId: `${idPrefix}-label`,
  descriptionId: `${idPrefix}-description`,
  hintId: `${idPrefix}-hint`,
});

/**
 * One row of a `SettingsList`: a label with an optional value and description, and optional
 * trailing content.
 *
 * Foundation's `ListItem` takes only strings for its text, so it can't render served copy with
 * links. This matches its Large, contained layout instead.
 */
export const SettingsRow = ({
  label,
  labelAccessory,
  value,
  description,
  idPrefix,
  hint,
  supporting,
  trailing,
}: SettingsRowProps): JSX.Element => {
  const { labelId, descriptionId, hintId } = settingsRowIds(idPrefix);
  const labelText = (
    <span id={labelId} className="text-title-medium content-emphasis">
      {label}
    </span>
  );

  return (
    <div role="listitem" className="flex items-center gap-xxlarge padding-x-xlarge padding-y-large">
      <div className="flex fill flex-col gap-xsmall min-width-0">
        <div className="flex flex-col">
          {labelAccessory ? (
            <div className="flex items-center gap-medium">
              {labelText}
              {labelAccessory}
            </div>
          ) : (
            labelText
          )}
          {value && (
            <span className="text-body-medium content-default text-truncate-end text-no-wrap">
              {value}
            </span>
          )}
        </div>
        {description && (
          <div id={descriptionId} className="text-body-small content-muted">
            {description}
          </div>
        )}
        {hint && (
          <span id={hintId} className="text-body-small content-muted">
            {hint}
          </span>
        )}
        {supporting}
      </div>
      {trailing && <div className="flex shrink-0 items-center gap-large">{trailing}</div>}
    </div>
  );
};
