import { Fragment } from "react";
import type { ViolationLayoutProps } from "./types";
import Timestamp from "../Timestamp";
import Timeline from "../Timeline/Timeline";
import WhatHappened from "../WhatHappened/WhatHappened";
import ActivityReviewed from "../ActivityReviewed/ActivityReviewed";
import SendAppealSection from "../SendAppealSection";

/** The violation details page's own layout: the decision's title and date, then the shared sections. */
const DefaultViolationLayout = ({
  violation,
  onShowAppealModal,
  onStartIdvFlow,
  eligibility,
}: ViolationLayoutProps) => (
  <Fragment>
    <div className="flex flex-col gap-xsmall padding-bottom-small">
      <span className="text-heading-small">{violation.i18n.rejectionTitle}</span>
      <Timestamp timestamp={violation.create_time} />
    </div>

    <Timeline violation={violation} />
    <WhatHappened violation={violation} />
    <ActivityReviewed violation={violation} />
    <SendAppealSection
      violation={violation}
      onShowAppealModal={onShowAppealModal}
      onStartIdvFlow={onStartIdvFlow}
      eligibility={eligibility}
    />
  </Fragment>
);

export default DefaultViolationLayout;
