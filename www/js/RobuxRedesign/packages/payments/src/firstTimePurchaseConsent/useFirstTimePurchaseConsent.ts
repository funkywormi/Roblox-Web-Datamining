import { useCallback, useEffect, useRef, useState } from "react";
import { getItem, setItem } from "@rbx/core-lib/local-storage";
import type { WithApiMetricsFn } from "../withApiMetrics/withApiMetrics";
import { getFeatureMetadata } from "./getFeatureMetadata";

function getConsentStorageKey(userId: string): string {
  return `firstTimePurchaseConsentAcknowledged_${userId}`;
}

function hasAcknowledgedConsent(userId: string): boolean {
  // @ts-expect-error -- This per-user key is generated dynamically and is not declared in LocalStorageRegistry.
  return getItem(getConsentStorageKey(userId)) === "true";
}

async function fetchShouldShowFirstTimePurchaseConsent(
  userId: string | undefined,
  withApiMetrics: WithApiMetricsFn<"GetFeatureMetadata">,
): Promise<boolean> {
  if (!userId || hasAcknowledgedConsent(userId)) {
    return false;
  }
  // A failed check doesn't show consent, even if withApiMetrics rethrows.
  const data = await getFeatureMetadata(userId, withApiMetrics).catch(() => undefined);
  return Boolean(data?.shouldShowFirstTimePurchaseConsent);
}

export function useFirstTimePurchaseConsent(
  userId: string | undefined,
  withApiMetrics: WithApiMetricsFn<"GetFeatureMetadata">,
): {
  shouldShowFirstTimePurchaseConsent: boolean | undefined;
  /**
   * Waits for whether to show consent. The hook starts the check on mount, so this usually waits
   * for that request. Checks at most once per user. Never rejects: a failed check resolves to false.
   */
  waitForFirstTimePurchaseConsentCheck: () => Promise<boolean>;
  markConsentAcknowledged: () => void;
} {
  const [shouldShowFirstTimePurchaseConsent, setShouldShowFirstTimePurchaseConsent] = useState<
    boolean | undefined
  >();
  const loadRef = useRef<{ userId: string | undefined; promise: Promise<boolean> } | undefined>(
    undefined,
  );

  const waitForFirstTimePurchaseConsentCheck = useCallback((): Promise<boolean> => {
    if (loadRef.current === undefined || loadRef.current.userId !== userId) {
      loadRef.current = {
        userId,
        promise: fetchShouldShowFirstTimePurchaseConsent(userId, withApiMetrics),
      };
    }
    return loadRef.current.promise;
  }, [userId, withApiMetrics]);

  useEffect(() => {
    // Known without asking the server, so the state is set right away.
    if (!userId || hasAcknowledgedConsent(userId)) {
      setShouldShowFirstTimePurchaseConsent(false);
      return undefined;
    }

    let cancelled = false;

    const check = waitForFirstTimePurchaseConsentCheck();
    // eslint-disable-next-line no-void
    void check.then(shouldShow => {
      // Acknowledging consent replaces the check, so a result that arrives after it is ignored.
      if (!cancelled && loadRef.current?.promise === check) {
        setShouldShowFirstTimePurchaseConsent(shouldShow);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [userId, waitForFirstTimePurchaseConsentCheck]);

  const markConsentAcknowledged = useCallback(() => {
    if (userId) {
      // @ts-expect-error -- This per-user key is generated dynamically and is not declared in LocalStorageRegistry.
      setItem(getConsentStorageKey(userId), "true");
    }
    // A later purchase on the same page must not ask again.
    loadRef.current = { userId, promise: Promise.resolve(false) };
    setShouldShowFirstTimePurchaseConsent(false);
  }, [userId]);

  return {
    shouldShowFirstTimePurchaseConsent,
    waitForFirstTimePurchaseConsentCheck,
    markConsentAcknowledged,
  };
}
