import { window } from "@rbx/core-lib/browser";
import type { SsoProvider } from "./types/ssoTypes";

const storageKey = "roblox.ssoRedirectHandoff";
const maxAttemptAgeMs = 30 * 60 * 1000;
const resumeWindowMs = 60 * 1000;

// While the picker owns a resumed attempt, the mounted signup form is idle.
let redirectCandidateActive = false;

export const isSsoRedirectCandidateActive = (): boolean => redirectCandidateActive;

export const releaseSsoRedirectCandidate = (): void => {
  redirectCandidateActive = false;
};

export type SsoAttemptMetadata = {
  provider: SsoProvider;
  ctx: string;
  startedAt: number;
};

type RedirectHandoff = SsoAttemptMetadata & {
  returnPage: string;
  phase: "outbound" | "candidate";
  resumeBy?: number;
};

const parseHandoff = (raw: string): RedirectHandoff | undefined => {
  const data: unknown = JSON.parse(raw);
  const now = Date.now();
  if (
    typeof data !== "object" ||
    data === null ||
    !("provider" in data) ||
    (data.provider !== "google" && data.provider !== "apple") ||
    !("ctx" in data) ||
    typeof data.ctx !== "string" ||
    !("startedAt" in data) ||
    typeof data.startedAt !== "number" ||
    !Number.isFinite(data.startedAt) ||
    data.startedAt > now ||
    now - data.startedAt > maxAttemptAgeMs ||
    !("returnPage" in data) ||
    typeof data.returnPage !== "string" ||
    !("phase" in data) ||
    (data.phase !== "outbound" && data.phase !== "candidate")
  ) {
    return undefined;
  }

  const resumeBy = "resumeBy" in data ? data.resumeBy : undefined;
  if (
    resumeBy !== undefined &&
    (typeof resumeBy !== "number" || !Number.isFinite(resumeBy) || resumeBy <= now)
  ) {
    return undefined;
  }

  return {
    provider: data.provider,
    ctx: data.ctx,
    startedAt: data.startedAt,
    returnPage: data.returnPage,
    phase: data.phase,
    resumeBy,
  };
};

export const clearSsoRedirectHandoff = (): void => {
  try {
    window?.sessionStorage.removeItem(storageKey);
  } catch {
    // The browser can block session storage.
  }
};

/** Only written after choosing same-tab navigation. The candidate session remains server-owned. */
export const saveSsoRedirectHandoff = (attempt: SsoAttemptMetadata): boolean => {
  if (!window) return false;
  try {
    const returnPage = new URL(window.location.origin);
    returnPage.pathname = window.location.pathname;
    returnPage.hash = window.location.hash;
    const query = new URLSearchParams(window.location.search);
    for (const [key, value] of query) {
      if (key.toLowerCase() === "returnurl" || key === "studio_trace_id") {
        returnPage.searchParams.append(key, value);
      }
    }
    const handoff: RedirectHandoff = {
      provider: attempt.provider,
      ctx: attempt.ctx,
      startedAt: attempt.startedAt,
      returnPage: returnPage.href,
      phase: "outbound",
    };
    window.sessionStorage.setItem(storageKey, JSON.stringify(handoff));
    return true;
  } catch {
    return false;
  }
};

/**
 * Returns undefined for a popup and null for a same-tab handoff that cannot be resumed.
 * An unusable same-tab handoff should never be offered to another tab.
 */
export const prepareSsoRedirectCandidateReturn = (): string | null | undefined => {
  if (!window) return undefined;
  let raw: string | null;
  try {
    raw = window.sessionStorage.getItem(storageKey);
  } catch {
    return undefined;
  }
  if (raw === null) return undefined;

  try {
    const handoff = parseHandoff(raw);
    if (handoff?.phase === "outbound") {
      const url = new URL(handoff.returnPage);
      if (url.origin === window.location.origin && !url.username && !url.password) {
        window.sessionStorage.setItem(
          storageKey,
          JSON.stringify({ ...handoff, phase: "candidate", resumeBy: Date.now() + resumeWindowMs }),
        );
        return url.href;
      }
    }
  } catch {
    // Malformed data or session storage became unavailable during the callback.
  }
  clearSsoRedirectHandoff();
  return null;
};

export const takeSsoRedirectCandidate = (): SsoAttemptMetadata | undefined => {
  if (!window) return undefined;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    const handoff = raw === null ? undefined : parseHandoff(raw);
    if (!handoff) {
      if (raw !== null) clearSsoRedirectHandoff();
      return undefined;
    }
    if (handoff.phase !== "candidate") return undefined;
    const url = new URL(handoff.returnPage);
    if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) {
      return undefined;
    }
    window.sessionStorage.removeItem(storageKey);
    redirectCandidateActive = true;
    const { provider, ctx, startedAt } = handoff;
    return { provider, ctx, startedAt };
  } catch {
    return undefined;
  }
};
