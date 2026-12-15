import { AuxiliaryRole, Layout, type Violation } from "@rbx/moderation-portal";

/**
 * How the violation details page lays out a violation, decided once from its data. The experience
 * layout is a provisional v0; everything it renders lives in violationDetails/layouts/experience.
 */
export type ResolvedLayout =
  | { kind: "default" }
  | {
      kind: "experience";
      experienceName: string;
      experienceId?: string;
      experienceIconUrl?: string;
      /** The place's name, only when it differs from the experience's. */
      placeName?: string;
    };

export type ExperienceLayout = Extract<ResolvedLayout, { kind: "experience" }>;

/**
 * The experience layout when the violation asks for it and names its experience. A missing layout,
 * one this client doesn't know, or an experience layout without a name gets the default layout.
 */
export const resolveViolationLayout = (violation: Violation): ResolvedLayout => {
  const auxiliaryItem = (role: string) => violation.auxiliary?.find(item => item.role === role);
  const experienceName = auxiliaryItem(AuxiliaryRole.EXPERIENCE_NAME)?.text;
  if (violation.layout !== Layout.EXPERIENCE || !experienceName) {
    return { kind: "default" };
  }
  const placeName = auxiliaryItem(AuxiliaryRole.PLACE_NAME)?.text;
  return {
    kind: "experience",
    experienceName,
    experienceId: auxiliaryItem(AuxiliaryRole.EXPERIENCE_ID)?.text,
    experienceIconUrl: auxiliaryItem(AuxiliaryRole.EXPERIENCE_ICON)?.url,
    placeName: placeName === experienceName ? undefined : placeName,
  };
};
