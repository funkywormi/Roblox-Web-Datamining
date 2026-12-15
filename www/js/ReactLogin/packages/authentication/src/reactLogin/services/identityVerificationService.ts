import { setItem } from "@rbx/core-lib/local-storage";
import { urlConstants } from "../constants/loginConstants";

declare module "@rbx/core-lib/local-storage" {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface LocalStorageRegistry {
    identityVerificationLoginTicket: string;
  }
}

export const storeIdentityVerificationLoginTicket = (
  identityVerificationLoginTicket: string,
): void => {
  setItem("identityVerificationLoginTicket", identityVerificationLoginTicket);
};

export const startIdentityVerification = (): void => {
  const identityUrl = urlConstants.koreaIdVerification;
  window.location.href = identityUrl;
};

export default {
  storeIdentityVerificationLoginTicket,
  startIdentityVerification,
};
