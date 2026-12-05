import { Fragment, type CSSProperties } from "react";
import { useTranslation } from "@rbx/core-scripts/react";
import type { EnrichedViolation } from "../../../util/violations";
import type { ExperienceLayout } from "../../../util/resolveViolationLayout";
import PolicyNames from "./PolicyNames";
import Timestamp from "../../Timestamp";

interface Props {
  violation: EnrichedViolation;
  layout: ExperienceLayout;
}

/**
 * Marks where the policy names go in the translated sentence. translateHtml wraps text between paired
 * tags, so it can't drop the list of policy links into a single placeholder.
 */
const POLICIES_MARK = "\u0000";

/** A long experience name wraps to two lines, then ends with an ellipsis. */
const twoLines: CSSProperties = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
};

/** "Your experience broke the rules against <policies>", with the policies as elements. */
const BrokeRulesAgainst = ({ violation }: { violation: EnrichedViolation }) => {
  const { translate } = useTranslation();
  const [before, after = ""] = translate("Label.TypeBrokeRulesAgainst", {
    // The experience layout always names an experience, whatever the evidence calls the content.
    type: translate("Label.TypeLower.Experience"),
    policies: POLICIES_MARK,
  }).split(POLICIES_MARK);

  return (
    <Fragment>
      {before}
      <PolicyNames violation={violation} />
      {after}
    </Fragment>
  );
};

/** Leads with the experience's name, then the policies it broke. */
const ExperienceHeader = ({ violation, layout }: Props) => (
  <div className="flex flex-col gap-xsmall padding-bottom-small">
    <span className="text-heading-small content-emphasis" style={twoLines}>
      {layout.experienceName}
    </span>
    <span className="text-body-large content-default">
      {violation.hasVisibleAbuseTypes ? (
        <BrokeRulesAgainst violation={violation} />
      ) : (
        violation.i18n.rejectionTitle
      )}
    </span>
    <Timestamp timestamp={violation.create_time} />
  </div>
);

export default ExperienceHeader;
