import { getAbsoluteUrl } from "@rbx/core-scripts/endpoints";
import { removeItem } from "@rbx/core-lib/local-storage";
import {
  koreaIdVerification,
  identityVerificationResultTokenName,
} from "../constants/signupConstants";

declare module "@rbx/core-lib/local-storage" {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface LocalStorageRegistry {
    identityVerificationResultToken: string;
  }
}

export const cleanupIdentityVerificationResultToken = (): void => {
  removeItem(identityVerificationResultTokenName);
};

export const identityVerificationResultTokenErrorHandler = (): void => {
  cleanupIdentityVerificationResultToken();
  window.location.href = getAbsoluteUrl(koreaIdVerification);
};

export const isUnderThresholdAge = (
  thresholdAge: number,
  year: string,
  month: string,
  day: string,
): boolean => {
  if (!year || !month || !day) {
    return false;
  }

  const testDate = new Date(`${month} ${day} ${year}`);
  const now = new Date();
  now.setFullYear(now.getFullYear() - thresholdAge);
  return testDate > now;
};

export default {
  cleanupIdentityVerificationResultToken,
  identityVerificationResultTokenErrorHandler,
  isUnderThresholdAge,
};
