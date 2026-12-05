import type { ViolationLayoutProps } from "./types";
import DefaultViolationLayout from "./DefaultViolationLayout";
import ExperienceViolationLayout from "./experience/ExperienceViolationLayout";

/** The violation's details below the page header, in the layout `enrichViolation` resolved for it. */
const ViolationDetailsLayout = ({
  violation,
  onShowAppealModal,
  onStartIdvFlow,
  eligibility,
}: ViolationLayoutProps) =>
  violation.resolvedLayout.kind === "experience" ? (
    <ExperienceViolationLayout
      violation={violation}
      layout={violation.resolvedLayout}
      onShowAppealModal={onShowAppealModal}
      onStartIdvFlow={onStartIdvFlow}
      eligibility={eligibility}
    />
  ) : (
    <DefaultViolationLayout
      violation={violation}
      onShowAppealModal={onShowAppealModal}
      onStartIdvFlow={onStartIdvFlow}
      eligibility={eligibility}
    />
  );

export default ViolationDetailsLayout;
