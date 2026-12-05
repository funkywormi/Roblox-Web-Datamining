import * as http from "@rbx/core-scripts/http";
import { postUsersInfo } from "@rbx/authentication-common/services/usersService";
import type { TUserData } from "@rbx/authentication-common/types/userTypes";
import { getHttpStatus, parseErrorCode } from "@rbx/authentication-common/utils/requestUtils";
import { getPasskeyChallenge } from "@rbx/authentication-common/services/passkeyService";
import {
  convertPublicKeyParametersToStandardBase64,
  formatCredentialAuthenticationResponseWeb,
  formatCredentialRequestWeb,
} from "@rbx/core-scripts/auth/fido2";
import { getAuthApiUrl } from "./ssoRedirectService";

const candidateUrl = `${getAuthApiUrl()}/v1/external/link-candidate`;

type LinkCandidateResponse = { userIds: number[]; email?: string | null };

export type LinkCandidates = {
  users: TUserData[];
  /** Email from the identity provider, when available. Empty and null normalize to absent. */
  email?: string;
};

export const loadLinkCandidates = async (): Promise<LinkCandidates> => {
  const { data } = await http.get<LinkCandidateResponse>({
    url: candidateUrl,
    withCredentials: true,
  });
  const ids = data?.userIds;
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    !ids.every(id => Number.isSafeInteger(id) && id > 0)
  ) {
    throw new Error("Invalid link-candidate response");
  }
  // The shared users service uses the public /v1/users endpoint without credentials.
  const users = await postUsersInfo(ids.map(String));
  const usersById = new Map(users.map(user => [user.id, user]));
  const orderedUsers = ids.map(id => {
    const user = usersById.get(id);
    if (!user) throw new Error("A candidate is unavailable");
    return user;
  });
  const { email } = data;
  return { users: orderedUsers, email: email === "" || email === null ? undefined : email };
};

/** The first factors a linking sign-in can use, in the order the server lists them. */
export type LinkStepUpFirstFactor = "Password" | "Passkey" | "EmailOtp";

const firstFactors: readonly LinkStepUpFirstFactor[] = ["Password", "Passkey", "EmailOtp"];

/**
 * One step of the linking sign-in, as `ConfirmLinkCandidateRequest.stepUp` takes it:
 * - `Password`: `code` is the password.
 * - `Passkey`: `sessionToken` is the passkey session and `code` the signed credential.
 * - `EmailOtp`: with no `code`, sends the email and answers `EmailOtpSent`. Then `sessionToken`
 *   is that ticket and `code` the emailed code.
 * - `TwoStepVerification`: `sessionToken` is the ticket from `TwoStepVerificationRequired` and
 *   `code` the 2-step verification token.
 */
export type LinkStepUp = {
  type: LinkStepUpFirstFactor | "TwoStepVerification";
  sessionToken?: string;
  code?: string;
};

export type LinkCandidateChoice = { userId: number; stepUp?: LinkStepUp } | { createNew: true };

export const confirmLinkCandidate = async (choice: LinkCandidateChoice): Promise<void> => {
  await http.post(
    {
      url: `${candidateUrl}/confirm`,
      withCredentials: true,
    },
    choice,
  );
};

export type LinkCandidateError =
  | "InvalidOrExpiredLinkCandidate"
  | "StepUpRequired"
  | "StepUpFailed"
  | "TwoStepVerificationRequired"
  | "IdentityAlreadyLinked"
  | "AccountAlreadyHasProvider"
  | "AccountHasOtherSsoProvider"
  | "TooManyAttempts"
  | "StepUpUnavailable"
  | "EmailOtpSent"
  | "Unknown";

// Keep in sync with LinkCandidateError in Roblox.Authentication.Api.Models.
const errorsByCode: Readonly<Record<number, LinkCandidateError>> = {
  1: "InvalidOrExpiredLinkCandidate",
  2: "StepUpRequired",
  3: "StepUpFailed",
  4: "TwoStepVerificationRequired",
  5: "IdentityAlreadyLinked",
  6: "AccountAlreadyHasProvider",
  7: "AccountHasOtherSsoProvider",
  8: "TooManyAttempts",
  9: "StepUpUnavailable",
  10: "EmailOtpSent",
};

export const getLinkCandidateError = (error: unknown): LinkCandidateError => {
  // The backend sends 429 too, but that can arrive without the error code.
  if (getHttpStatus(error) === 429) return "TooManyAttempts";
  const code = parseErrorCode(error);
  return code === null ? "Unknown" : (errorsByCode[code] ?? "Unknown");
};

/* The step-up errors carry their next step in `errors[0].fieldData`, a JSON string. The
 * http service rejects with the response, which nests the body under `data`. */
const readFieldData = (error: unknown): Record<string, unknown> | null => {
  const body =
    typeof error === "object" && error !== null && "data" in error
      ? (error as { data: unknown }).data
      : error;
  const errors =
    typeof body === "object" && body !== null ? (body as { errors?: unknown }).errors : undefined;
  if (!Array.isArray(errors)) return null;
  const first: unknown = errors[0];
  const fieldData =
    typeof first === "object" && first !== null
      ? (first as { fieldData?: unknown }).fieldData
      : undefined;
  if (typeof fieldData !== "string" || fieldData === "") return null;
  try {
    const parsed: unknown = JSON.parse(fieldData);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

const readString = (data: Record<string, unknown> | null, key: string): string | null => {
  const value = data?.[key];
  return typeof value === "string" && value !== "" ? value : null;
};

/** The first factors a `StepUpRequired` lists, known types only, in the server's order. */
export const getStepUpAllowedTypes = (error: unknown): LinkStepUpFirstFactor[] => {
  const allowed = readFieldData(error)?.allowedTypes;
  if (!Array.isArray(allowed)) return [];
  return allowed.filter(
    (type, index): type is LinkStepUpFirstFactor =>
      firstFactors.includes(type as LinkStepUpFirstFactor) && allowed.indexOf(type) === index,
  );
};

/** The ticket an `EmailOtpSent` carries, to send back with the code. */
export const getEmailOtpTicket = (error: unknown): string | null =>
  readString(readFieldData(error), "stepUpTicket");

export type LinkTwoStepVerification = { challengeId: string; stepUpTicket: string };

/** The 2-step verification challenge a `TwoStepVerificationRequired` carries. */
export const getTwoStepVerification = (error: unknown): LinkTwoStepVerification | null => {
  const data = readFieldData(error);
  const challengeId = readString(data, "challengeId");
  const stepUpTicket = readString(data, "stepUpTicket");
  return challengeId && stepUpTicket ? { challengeId, stepUpTicket } : null;
};

/** Whether this browser can be asked for a passkey at all. */
export const isPasskeySupported = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.PublicKeyCredential !== "undefined" &&
  typeof navigator.credentials?.get === "function";

/**
 * Asks the browser for a passkey for the account being linked and returns the step to confirm
 * with. The prompt is user-initiated (`required` mediation), like the login page's passkey button.
 * Rejects with the browser's DOMException when the user cancels the prompt.
 */
export const signInWithPasskey = async (signal?: AbortSignal): Promise<LinkStepUp> => {
  const { authenticationOptions, sessionId } = await getPasskeyChallenge();
  if (signal?.aborted) throw new DOMException("The passkey request was aborted.", "AbortError");
  const options = convertPublicKeyParametersToStandardBase64(authenticationOptions);
  const credential = await navigator.credentials.get({
    // formatCredentialRequestWeb builds request options; its declared return type is the
    // creation options type it was migrated with.
    publicKey: formatCredentialRequestWeb(
      JSON.stringify(options),
    ) as unknown as PublicKeyCredentialRequestOptions,
    mediation: "required",
    signal,
  });
  if (!credential) throw new Error("No passkey credential");
  return {
    type: "Passkey",
    sessionToken: sessionId,
    code: formatCredentialAuthenticationResponseWeb(credential as PublicKeyCredential),
  };
};
