import { Fragment, useEffect, useRef, useState } from "react";
import { Link } from "@rbx/foundation-ui";
import { useTranslation } from "@rbx/core-scripts/react";
import type { EnrichedViolation } from "../../../util/violations";
import { getVisibleAbuseTypeNames } from "../../../util/getFilteredAbuseTypes";
import { getCommunityStandardsSection, getPolicyEducation } from "./policyEducation";
import { getCommunityStandardsUrl } from "../../../../../shared/url";
import PolicyCard from "./PolicyCard";

/**
 * The policies the violation broke, emphasized, named exactly as translated, and joined as a list
 * in the user's language ("A, B, and C"). Each policy with asset policy education opens its own
 * card, titled with the policy's name; the others link to their section of the Community Standards.
 */
const PolicyNames = ({ violation }: { violation: EnrichedViolation }) => {
  const { translate, intl } = useTranslation();
  const [selected, setSelected] = useState<ReturnType<typeof getVisibleAbuseTypeNames>[number]>();
  const [cardOpen, setCardOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  // The card is opened without a dialog trigger, so return focus to the name that opened it.
  useEffect(() => {
    if (!cardOpen) triggerRef.current?.focus();
  }, [cardOpen]);

  const policies = getVisibleAbuseTypeNames(violation.abuse_type_keys, translate);
  const names = policies.map(({ name }) => name);
  // Browsers without Intl.ListFormat (e.g. Safari before 14.1) get the names joined with commas.
  const listParts =
    typeof Intl.ListFormat === "function"
      ? new Intl.ListFormat(intl.locale, { type: "conjunction" }).formatToParts(names)
      : names.flatMap((value, index) => [
          ...(index > 0 ? [{ type: "literal", value: ", " }] : []),
          { type: "element", value },
        ]);

  // The list's elements come back in the order of the names given to it.
  const remainingPolicies = policies.values();

  return (
    <Fragment>
      {listParts.map(part => {
        if (part.type === "literal") {
          return part.value;
        }
        const policy = remainingPolicies.next().value;
        if (!policy) {
          return part.value;
        }
        const { abuseType } = policy;
        return getPolicyEducation(abuseType) ? (
          <Link
            key={abuseType}
            as="button"
            type="button"
            variant="Inline"
            color="Emphasis"
            underline="always"
            className="text-title-medium"
            aria-haspopup="dialog"
            onClick={event => {
              triggerRef.current = event.currentTarget;
              setSelected(policy);
              setCardOpen(true);
            }}
          >
            {part.value}
          </Link>
        ) : (
          <Link
            key={abuseType}
            href={getCommunityStandardsUrl(getCommunityStandardsSection(abuseType))}
            target="_blank"
            rel="noreferrer"
            isExternal={false}
            variant="Inline"
            color="Emphasis"
            underline="always"
            className="text-title-medium"
          >
            {part.value}
          </Link>
        );
      })}

      <PolicyCard
        open={cardOpen}
        onClose={() => {
          setCardOpen(false);
        }}
        policyName={selected?.name}
        education={selected && getPolicyEducation(selected.abuseType)}
        communityStandardsSection={selected && getCommunityStandardsSection(selected.abuseType)}
      />
    </Fragment>
  );
};

export default PolicyNames;
