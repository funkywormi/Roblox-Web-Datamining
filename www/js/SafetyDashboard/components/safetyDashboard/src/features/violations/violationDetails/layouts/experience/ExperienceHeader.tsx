import { Fragment, useState, type CSSProperties } from "react";
import { useTranslation } from "@rbx/core-scripts/react";
import { Link, Media } from "@rbx/foundation-ui";
import { getCreatorHubExperienceUrl } from "../../../../../shared/url";
import type { EnrichedViolation } from "../../../util/violations";
import type { ExperienceLayout } from "../../../util/resolveViolationLayout";
import PolicyNames from "./PolicyNames";

interface Props {
  violation: EnrichedViolation;
  layout: ExperienceLayout;
}

/**
 * Marks where the policy names go in the translated sentence. translateHtml wraps text between paired
 * tags, so it can't drop the list of policy links into a single placeholder.
 */
const POLICIES_MARK = "\u0000";

/** A long experience or place name wraps to two lines, then ends with an ellipsis. */
const twoLines: CSSProperties = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
};

/** "Your game broke the rules against <policies>", with the policies as elements. */
const BrokeRulesAgainst = ({ violation }: { violation: EnrichedViolation }) => {
  const { translate } = useTranslation();
  const [before, after = ""] = translate("Label.TypeBrokeRulesAgainst", {
    // Always "game", as in the violations list, whatever the evidence calls the content.
    type: translate("Label.TypeLower.Game"),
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

/** Leads with the experience's icon and name, then the policies it broke. */
const ExperienceHeader = ({ violation, layout }: Props) => {
  const [failedIconUrl, setFailedIconUrl] = useState<string>();
  const { experienceName, experienceId, experienceIconUrl, placeName } = layout;
  const creatorHubUrl = experienceId && getCreatorHubExperienceUrl(experienceId);
  const icon = experienceIconUrl && experienceIconUrl !== failedIconUrl && (
    <Media
      src={experienceIconUrl}
      alt=""
      aspectRatio="1:1"
      containerClassName="size-1500 medium:size-1900 shrink-0 radius-medium stroke-standard stroke-default bg-shift-200"
      onError={() => {
        setFailedIconUrl(experienceIconUrl);
      }}
    />
  );

  return (
    <div className="flex items-center gap-medium padding-bottom-small">
      {icon &&
        (creatorHubUrl ? (
          // The same link as the name, so it stays out of the tab order and screen readers.
          <a
            href={creatorHubUrl}
            target="_blank"
            rel="noreferrer"
            tabIndex={-1}
            aria-hidden="true"
            className="shrink-0"
          >
            {icon}
          </a>
        ) : (
          icon
        ))}
      <div className="flex flex-col gap-xsmall min-width-0">
        {creatorHubUrl ? (
          <Link
            href={creatorHubUrl}
            target="_blank"
            rel="noreferrer"
            isExternal={false}
            color="Emphasis"
            className="text-heading-small medium:text-heading-medium self-start max-width-full"
          >
            {/* The link lays out as inline-flex, so the two-line clamp goes on its text. */}
            <span className="min-width-0" style={twoLines}>
              {experienceName}
            </span>
          </Link>
        ) : (
          <span
            className="text-heading-small medium:text-heading-medium content-emphasis"
            style={twoLines}
          >
            {experienceName}
          </span>
        )}
        {placeName && (
          <span className="text-body-small content-default" style={twoLines}>
            {placeName}
          </span>
        )}
        <span className="text-body-medium content-default">
          {violation.hasVisibleAbuseTypes ? (
            <BrokeRulesAgainst violation={violation} />
          ) : (
            violation.i18n.rejectionTitle
          )}
        </span>
      </div>
    </div>
  );
};

export default ExperienceHeader;
