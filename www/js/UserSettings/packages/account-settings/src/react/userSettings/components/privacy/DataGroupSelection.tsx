import React, { useState } from "react";
import { useTranslation } from "react-utilities";
import { Button } from "react-style-guide";
import { Button as FoundationButton, Checkbox } from "@rbx/foundation-ui";
import privacyTranslationConstants, {
  getOptionalDataGroup,
} from "../../constants/contentConstants/privacyTranslationConstants";
import commonTranslationConstants from "../../constants/contentConstants/commonTranslationConstants";
import { rightToAccessHelpPageUrl } from "../../constants/urlConstants";

type DataGroupSelectionProps = {
  // Optional group ids the backend offers; ids with no text are not shown.
  offered: string[];
  description: React.ReactNode;
  isSubmitting?: boolean;
  onSubmit: (bundles: string[]) => void;
  onCancel: () => void;
};

function DataGroupSelection({
  offered,
  description,
  isSubmitting = false,
  onSubmit,
  onCancel,
}: DataGroupSelectionProps): JSX.Element {
  const { translate } = useTranslation();
  const groups = offered.flatMap(id => {
    const keys = getOptionalDataGroup(id);
    return keys ? [{ id, ...keys }] : [];
  });
  const [selected, setSelected] = useState<string[]>([]);
  const { standardDataGroup } = privacyTranslationConstants;

  const toggle = (id: string) =>
    setSelected(current =>
      current.includes(id) ? current.filter(selectedId => selectedId !== id) : [...current, id],
    );

  // One bordered list, one row per group, divided like the package's other settings lists.
  const listClassName =
    "stroke-standard stroke-default radius-large clip [&>div+div]:[border-top:var(--stroke-standard)_solid_var(--color-stroke-default)]";

  return (
    <div className="flex flex-col gap-large">
      <div className="text-body-medium content-default">{description}</div>

      <div
        role="group"
        aria-labelledby="data-group-always-included"
        className="flex flex-col gap-small"
      >
        <h4
          id="data-group-always-included"
          className="text-title-medium content-emphasis margin-none"
        >
          {translate(privacyTranslationConstants.dataAlwaysIncludedLabel)}
        </h4>
        <div className={listClassName}>
          {/* Not a choice, so the text keeps full contrast; only the locked box looks disabled. */}
          <div className="padding-large flex items-start justify-between gap-medium">
            <div className="flex flex-col gap-xsmall">
              <span
                id="data-group-standard-packet-label"
                className="text-body-large content-emphasis"
              >
                {translate(standardDataGroup.label)}
              </span>
              <span
                id="data-group-standard-packet-description"
                className="text-body-medium content-default"
              >
                {translate(standardDataGroup.description)}
              </span>
            </div>
            <Checkbox
              id="data-group-standard-packet"
              size="Medium"
              aria-labelledby="data-group-standard-packet-label"
              aria-describedby="data-group-standard-packet-description"
              isChecked
              isDisabled
            />
          </div>
        </div>
      </div>

      {groups.length > 0 && (
        <div
          role="group"
          aria-labelledby="data-group-optional"
          aria-describedby="data-group-optional-hint"
          className="flex flex-col gap-small"
        >
          <div className="flex items-center justify-between">
            <h4 id="data-group-optional" className="text-title-medium content-emphasis margin-none">
              {translate(privacyTranslationConstants.addMoreDataLabel)}
            </h4>
            <FoundationButton
              size="Small"
              variant="Link"
              onClick={() => setSelected(groups.map(group => group.id))}
            >
              {translate(privacyTranslationConstants.selectAllBtnText)}
            </FoundationButton>
          </div>
          <span id="data-group-optional-hint" className="text-body-small content-muted">
            {translate(privacyTranslationConstants.dataNotIncludedUnlessSelectedDescription)}
          </span>
          <div className={listClassName}>
            {/* Checkbox only links its hint inside a CheckboxGroup, whose layout breaks this
                list, so each row renders its own label and description and links them. */}
            {groups.map(group => {
              const checkboxId = `data-group-${group.id}`;
              return (
                <div
                  className="padding-large flex items-start justify-between gap-medium"
                  key={group.id}
                >
                  <label
                    htmlFor={checkboxId}
                    className="flex flex-col grow-1 gap-xsmall cursor-pointer"
                  >
                    <span
                      id={`${checkboxId}-label`}
                      className="text-body-medium padding-top-xxsmall content-emphasis"
                    >
                      {translate(group.label)}
                    </span>
                    <span
                      id={`${checkboxId}-description`}
                      className="text-body-medium content-default"
                    >
                      {translate(group.description)}
                    </span>
                  </label>
                  <Checkbox
                    id={checkboxId}
                    size="Medium"
                    aria-labelledby={`${checkboxId}-label`}
                    aria-describedby={`${checkboxId}-description`}
                    isChecked={selected.includes(group.id)}
                    onCheckedChange={() => toggle(group.id)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-small">
        <Button
          size={Button.sizes.medium}
          variant={Button.variants.secondary}
          width={Button.widths.default}
          isDisabled={isSubmitting}
          onClick={onCancel}
        >
          {translate(commonTranslationConstants.cancel)}
        </Button>
        <Button
          size={Button.sizes.medium}
          variant={Button.variants.primary}
          width={Button.widths.default}
          isDisabled={isSubmitting}
          onClick={() =>
            onSubmit(groups.filter(group => selected.includes(group.id)).map(g => g.id))
          }
        >
          {translate(commonTranslationConstants.continue)}
        </Button>
      </div>

      {/* Underlined so the link doesn't rely on color alone. */}
      <div
        className="text-body-small content-default"
        dangerouslySetInnerHTML={{
          __html: translate(privacyTranslationConstants.dataRequestHelpCenterDescription, {
            linkStart: `<a class="text-link underline" target="_blank" rel="noreferrer" href="${rightToAccessHelpPageUrl}">`,
            linkEnd: "</a>",
          }),
        }}
      />
    </div>
  );
}

export default DataGroupSelection;
