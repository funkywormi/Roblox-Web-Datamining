import { AuxiliaryRole, Layout, type Violation } from "@rbx/moderation-portal";

/**
 * How the violation details page lays out a violation, decided once from its data. The experience
 * layout is a provisional v0; everything it renders lives in violationDetails/layouts/experience.
 */
export type ResolvedLayout = { kind: "default" } | { kind: "experience"; experienceName: string };

export type ExperienceLayout = Extract<ResolvedLayout, { kind: "experience" }>;

/** Auxiliary roles are typed as strings, so the enum value is widened once to compare against them. */
const EXPERIENCE_NAME: string = AuxiliaryRole.EXPERIENCE_NAME;

/**
 * The experience layout when the violation asks for it and names its experience. A missing layout,
 * one this client doesn't know, or an experience layout without a name gets the default layout.
 */
export const resolveViolationLayout = (violation: Violation): ResolvedLayout => {
  const experienceName = violation.auxiliary?.find(item => item.role === EXPERIENCE_NAME)?.text;
  return violation.layout === Layout.EXPERIENCE && experienceName
    ? { kind: "experience", experienceName }
    : { kind: "default" };
};
