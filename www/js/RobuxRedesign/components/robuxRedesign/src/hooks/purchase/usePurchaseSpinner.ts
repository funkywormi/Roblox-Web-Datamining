import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { window } from "@rbx/core-lib/browser";
import { BuyRobuxPageContext } from "../../contexts/BuyRobuxPageContext";
import type {
  PurchaseSpinner,
  PurchaseSpinnerAttempt,
} from "../../contexts/PurchaseSpinnerContext";
import type { PurchaseHandoffTarget, PurchaseStepOutcome } from "../../types/purchaseStepOutcome";
import { isNextJs } from "../../utils/isNextJs";
import {
  getPurchaseSpinnerPlatform,
  type PurchaseSpinnerEndedReport,
  type PurchaseSpinnerEntry,
  type PurchaseSpinnerLateSignal,
  type PurchaseSpinnerPlatform,
  type PurchaseSpinnerTelemetryContext,
  reportPurchaseSpinnerEnded,
  reportPurchaseSpinnerLateHandoffSignal,
  reportPurchaseSpinnerLateSettle,
  reportPurchaseTapWhilePending,
} from "../../utils/purchaseSpinnerTelemetry";
import {
  PURCHASE_HANDOFF_TIMEOUT_MS,
  type PurchaseHandoffSignal,
  waitForPurchaseHandoff,
} from "../../utils/waitForPurchaseHandoff";

/** Longest a purchase step can show the spinner before it ends anyway. */
export const PURCHASE_SPINNER_TIMEOUT_MS = 30000;

/** Longest the spinner waits for an iOS native store handoff. */
export const IOS_NATIVE_PURCHASE_HANDOFF_TIMEOUT_MS = 3000;

/** Longest the spinner waits for an Android native store handoff. */
export const ANDROID_NATIVE_PURCHASE_HANDOFF_TIMEOUT_MS = 10000;

/**
 * How long the spinner waits for a native store handoff on iOS and Android, or undefined for the
 * 30-second default. On iOS, native shows its own spinner and blurs the page within about 40 ms,
 * so the cap only matters when no signal comes: mostly a repeat purchase on the same page, or
 * native's "previous purchase in progress" alert. On Android, the page is hidden when the Play
 * sheet opens, usually within 2 seconds, so the cap mostly ends attempts that get no signal, or
 * where a native dialog is still open.
 */
function getHandoffCapMs(
  platform: PurchaseSpinnerPlatform,
  to: PurchaseHandoffTarget,
): number | undefined {
  if (to !== "nativeStore") {
    return undefined;
  }
  if (platform === "ios") {
    return IOS_NATIVE_PURCHASE_HANDOFF_TIMEOUT_MS;
  }
  if (platform === "android") {
    return ANDROID_NATIVE_PURCHASE_HANDOFF_TIMEOUT_MS;
  }
  return undefined;
}

type AttemptState = {
  entry: PurchaseSpinnerEntry;
  startedAt: number;
  tapsWhilePending: number;
  isEnded: boolean;
  timer?: number;
  stopWaitingForHandoff?: () => void;
};

/** An attempt a native store handoff cap ended, still listening for a late handoff signal. */
type LateSignalListener = {
  entry: PurchaseSpinnerEntry;
  cappedAt: number;
  stop: () => void;
};

const now = (): number => window?.performance.now() ?? Date.now();

const HANDOFF_ENDS = {
  blur: "handoffBlur",
  hidden: "handoffHidden",
  pageshow: "handoffPageshow",
  timeout: "handoffTimeout",
  noWindow: "handoffNoWindow",
} as const satisfies Record<PurchaseHandoffSignal, PurchaseSpinnerEndedReport["end"]>;

const LATE_SIGNALS = {
  blur: "blur",
  hidden: "hidden",
  pageshow: "pageshow",
  timeout: "none",
  noWindow: "none",
} as const satisfies Record<PurchaseHandoffSignal, PurchaseSpinnerLateSignal>;

/**
 * The purchase spinner. With `showsSpinner`, it shows while a purchase is in progress and ignores
 * other taps meanwhile. Without it (the .NET page), it never shows or blocks a tap, but measures and
 * reports each attempt the same way, as a baseline for the Next.js page.
 */
export function usePurchaseSpinner({ showsSpinner }: { showsSpinner: boolean }): PurchaseSpinner {
  const { deviceMeta } = useContext(BuyRobuxPageContext);
  const telemetry = useMemo(
    (): PurchaseSpinnerTelemetryContext => ({
      deviceMeta,
      platform: getPurchaseSpinnerPlatform(deviceMeta),
      stack: isNextJs() ? "nextjs" : "dotnet",
    }),
    [deviceMeta],
  );
  // Read by the attempts' timers and handoff waits, which outlive the render that started them.
  const telemetryRef = useRef(telemetry);
  useEffect(() => {
    telemetryRef.current = telemetry;
  }, [telemetry]);

  const [isVisible, setIsVisible] = useState(false);
  // Attempts still in progress. With `showsSpinner` there's at most one, and a ref so a second tap
  // in the same render is ignored too.
  const pendingRef = useRef(new Set<AttemptState>());
  // The attempt the spinner is showing for.
  const shownRef = useRef<AttemptState | undefined>(undefined);
  // Attempts a native store handoff cap ended that still listen for a late handoff signal. They
  // only report.
  const lateRef = useRef(new Set<LateSignalListener>());

  const begin = useCallback(
    (entry: PurchaseSpinnerEntry): PurchaseSpinnerAttempt | undefined => {
      // A new attempt ends the late listeners: no signal arrived and the user tried again.
      for (const listener of lateRef.current) {
        listener.stop();
        reportPurchaseSpinnerLateHandoffSignal(telemetryRef.current, {
          entry: listener.entry,
          signal: "newTap",
          delayMs: now() - listener.cappedAt,
        });
      }
      lateRef.current.clear();

      const pending = pendingRef.current;
      if (pending.size > 0) {
        reportPurchaseTapWhilePending(telemetryRef.current, entry);
        for (const other of pending) {
          other.tapsWhilePending += 1;
        }
        if (showsSpinner) {
          return undefined;
        }
      }

      const attempt: AttemptState = {
        entry,
        startedAt: now(),
        tapsWhilePending: 0,
        isEnded: false,
      };

      const finish = (
        end: PurchaseSpinnerEndedReport["end"],
        extra: Pick<PurchaseSpinnerEndedReport, "handoff" | "detail"> = {},
      ) => {
        if (attempt.isEnded) {
          return;
        }
        attempt.isEnded = true;
        window?.clearTimeout(attempt.timer);
        attempt.stopWaitingForHandoff?.();
        pending.delete(attempt);
        if (shownRef.current === attempt) {
          shownRef.current = undefined;
          setIsVisible(false);
        }
        reportPurchaseSpinnerEnded(telemetryRef.current, {
          entry,
          end,
          durationMs: now() - attempt.startedAt,
          tapsWhilePending: attempt.tapsWhilePending,
          ...extra,
        });
      };

      // After a native store handoff cap, measures what arrives until 30 seconds after the handoff,
      // or until a new attempt begins. It only reports: the attempt has already ended, so it never
      // touches the spinner or the tap lock.
      const listenForLateSignal = (capMs: number) => {
        const late = lateRef.current;
        const listener: LateSignalListener = { entry, cappedAt: now(), stop: () => undefined };
        late.add(listener);
        listener.stop = waitForPurchaseHandoff(signal => {
          late.delete(listener);
          const lateSignal = LATE_SIGNALS[signal];
          reportPurchaseSpinnerLateHandoffSignal(telemetryRef.current, {
            entry,
            signal: lateSignal,
            delayMs: lateSignal === "none" ? undefined : now() - listener.cappedAt,
          });
        }, PURCHASE_HANDOFF_TIMEOUT_MS - capMs);
      };

      pending.add(attempt);
      if (showsSpinner) {
        shownRef.current = attempt;
        setIsVisible(true);
      }
      // A step that never settles must not leave the page blocked.
      attempt.timer = window?.setTimeout(() => {
        finish("stepTimeout");
      }, PURCHASE_SPINNER_TIMEOUT_MS);

      return {
        settle: (outcome: PurchaseStepOutcome) => {
          if (attempt.isEnded) {
            reportPurchaseSpinnerLateSettle(telemetryRef.current);
            return;
          }
          switch (outcome.kind) {
            case "handedOff": {
              if (attempt.stopWaitingForHandoff) {
                return;
              }
              window?.clearTimeout(attempt.timer);
              const handedOffAt = now();
              const capMs = getHandoffCapMs(telemetryRef.current.platform, outcome.to);
              attempt.stopWaitingForHandoff = waitForPurchaseHandoff(signal => {
                finish(HANDOFF_ENDS[signal], {
                  handoff: { signal, waitMs: now() - handedOffAt },
                  detail: outcome.to,
                });
                if (capMs !== undefined && signal === "timeout") {
                  listenForLateSignal(capMs);
                }
              }, capMs ?? PURCHASE_HANDOFF_TIMEOUT_MS);
              break;
            }
            case "superseded":
              // On .NET the newer prepare's tap began its own attempt, so this one ends now. With
              // the spinner no tap can begin one meanwhile: the newer prepare came from the quick
              // pay modal (another payment method, or a retry), and ending would hide the spinner
              // while it runs, so it's left to the timeout.
              if (!showsSpinner) {
                finish("superseded");
              }
              break;
            case "failed":
              finish("failed", { detail: outcome.reason });
              break;
            case "modal":
              finish("modal", { detail: outcome.modal });
              break;
          }
        },
      };
    },
    [showsSpinner],
  );

  useEffect(
    () => () => {
      for (const attempt of pendingRef.current) {
        window?.clearTimeout(attempt.timer);
        attempt.stopWaitingForHandoff?.();
      }
      pendingRef.current.clear();
      for (const listener of lateRef.current) {
        listener.stop();
      }
      lateRef.current.clear();
    },
    [],
  );

  return useMemo(() => ({ isVisible, begin }), [isVisible, begin]);
}
