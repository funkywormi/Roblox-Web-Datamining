import { isHTTPError } from "../features/violations/util/violations";
import { trimField } from "./appealsEvents";

const UNKNOWN_ERROR = "Unknown error";

export type ApiErrorDetails = {
  statusCode: number;
  message: string;
};

const formatData = (data: unknown): string | undefined => {
  if (!data) {
    return undefined;
  }
  if (typeof data === "string") {
    return data.trim() || undefined;
  }
  try {
    return JSON.stringify(data);
  } catch {
    return undefined;
  }
};

/**
 * Extracts `{ statusCode, message }` from query errors for telemetry.
 * `@rbx/core-scripts/http` rejects with a plain `AxiosResponse` on HTTP errors
 * and `undefined` on network/CORS failures, so `String(error)` logs
 * `"[object Object]"` or `"undefined"`.
 */
export const extractApiErrorDetails = (error: unknown): ApiErrorDetails => {
  let statusCode = 0;
  let message: string | undefined;

  if (isHTTPError(error)) {
    statusCode = error.status;
    const statusText = typeof error.statusText === "string" ? error.statusText.trim() : undefined;
    message = formatData(error.data) ?? statusText;
  } else if (error instanceof Error) {
    message = error.message || error.name;
  } else if (typeof error === "string") {
    message = error.trim();
  }

  return {
    statusCode,
    message: trimField(message) ?? UNKNOWN_ERROR,
  };
};
