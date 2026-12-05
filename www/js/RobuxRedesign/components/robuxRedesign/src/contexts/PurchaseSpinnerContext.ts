import { createContext } from "react";
import type { PurchaseStepOutcome } from "../types/purchaseStepOutcome";
import type { PurchaseSpinnerEntry } from "../utils/purchaseSpinnerTelemetry";

/**
 * One purchase attempt's hold on the spinner. Settling it does nothing once it has already ended,
 * by its step or the 30-second timeout, so a step that finishes late can't end a newer purchase's
 * spinner.
 */
export type PurchaseSpinnerAttempt = {
  /**
   * Ends the spinner the way the step finished. A modal or a failure ends it right away. A handoff
   * keeps it until the window loses focus, the page is hidden or restored from the back-forward
   * cache, or 30 seconds pass (3 seconds for an iOS native store handoff, where native blurs the
   * page right away, and 10 seconds for an Android one, where the Play sheet hides the page within
   * about 2 seconds). A superseded quick pay prepare ends it right away on the .NET page, and leaves
   * it to the 30-second timeout where the spinner shows.
   */
  settle: (outcome: PurchaseStepOutcome) => void;
};

/**
 * The full-screen spinner shown while a purchase is in progress.
 *
 * Each step that starts or continues a purchase calls `begin`, and settles the attempt it returns
 * with the step's outcome. The step that continues after a modal starts a new attempt.
 */
export type PurchaseSpinner = {
  isVisible: boolean;
  /**
   * Starts an attempt for a purchase step. Returns undefined when the spinner is showing for
   * another purchase, so the tap that called it is ignored.
   */
  begin: (entry: PurchaseSpinnerEntry) => PurchaseSpinnerAttempt | undefined;
};

const noAttempt: PurchaseSpinnerAttempt = { settle: () => undefined };

/** A spinner that never shows and never blocks a tap. The default outside a provider. */
export const noPurchaseSpinner: PurchaseSpinner = {
  isVisible: false,
  begin: () => noAttempt,
};

export const PurchaseSpinnerContext = createContext<PurchaseSpinner>(noPurchaseSpinner);
