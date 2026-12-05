import { Fragment } from "react";
import type { ViolationLayoutProps } from "../types";
import type { ExperienceLayout } from "../../../util/resolveViolationLayout";
import Timeline from "../../Timeline/Timeline";
import WhatHappened from "../../WhatHappened/WhatHappened";
import ActivityReviewed from "../../ActivityReviewed/ActivityReviewed";
import SendAppealSection from "../../SendAppealSection";
import ExperienceHeader from "./ExperienceHeader";

type Props = ViolationLayoutProps & { layout: ExperienceLayout };

/** The provisional experience layout: the experience's header, then the shared sections. */
const ExperienceViolationLayout = ({
  violation,
  layout,
  onShowAppealModal,
  onStartIdvFlow,
  eligibility,
}: Props) => (
  <Fragment>
    <ExperienceHeader violation={violation} layout={layout} />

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

export default ExperienceViolationLayout;
