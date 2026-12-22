export const streamCtaLayer = "Notifications.StreamCTA";
export const streamCtaProject = 1;
const streamCtaExperiment = "Notifications.StreamCTA.Experiment";
const streamCtaParameter = "FFlagStreamNotifCTARevamp";

export type StreamCtaAssignment = {
  treatment: boolean;
  logExposure: () => void;
};

type LayerEnrollment = {
  experimentName?: string | null;
  experimentVariant?: string | null;
  primaryUnit?: string | null;
  primaryUnitValue?: unknown;
  parameters?: Record<string, unknown> | null;
};

export const readStreamCtaTreatment = (
  enrollment: LayerEnrollment | undefined,
  userId: string,
): boolean | undefined => {
  const value = enrollment?.parameters?.[streamCtaParameter];
  if (
    typeof value !== "boolean" ||
    enrollment?.experimentName !== streamCtaExperiment ||
    !enrollment.experimentVariant ||
    enrollment.primaryUnit?.toLowerCase() !== "userid" ||
    (enrollment.primaryUnitValue !== userId && enrollment.primaryUnitValue !== Number(userId))
  ) {
    return undefined;
  }
  return value;
};
