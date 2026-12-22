import { useCallback, useLayoutEffect, useState } from "react";
import type { RefObject } from "react";
import { document, window } from "@rbx/core-lib/browser";

/** Space kept between the banner's right edge and the viewport edge. */
export const VIEWPORT_EDGE_MARGIN = 16;

/** Never squeeze the label below this. */
export const MIN_FITTED_TEXT_WIDTH = 64;

export type FittedBannerText = {
  /** Max width for the label, or undefined to leave it unconstrained. */
  textMaxWidth?: number;
  /** False when the added element can't fit without widening an overflowing row. */
  addedFits: boolean;
};

const isSameFit = (a: FittedBannerText | undefined, b: FittedBannerText | undefined) =>
  a?.textMaxWidth === b?.textMaxWidth && a?.addedFits === b?.addedFits;

/**
 * Sizes a banner's truncating label once something (`addedRef`, e.g. the
 * expiration pill) is added after it, without pushing anything further off-screen.
 *
 * The catalog search row doesn't shrink with the window, so flexbox can't keep the
 * banner on-screen; a wider banner pushes the dismiss button, Buy Robux and the
 * cart past the viewport edge. So the label gets:
 *
 * 1. The width that keeps the banner as wide as it was without the added element.
 *    If the copy is too short for that (under the added width plus
 *    `MIN_FITTED_TEXT_WIDTH`), the added element only fits by widening the banner:
 *    allowed into free space, otherwise `addedFits` is false and the caller hides
 *    it, leaving the banner as it was.
 * 2. More, up to its full text, only while the page doesn't overflow sideways (the
 *    row has free space, e.g. on wide screens), less whatever overflow it causes.
 * 3. No more than keeps the banner itself inside the viewport, which can bring the
 *    dismiss button back on-screen where the row already overflowed.
 *
 * Widths are tried on the label directly and read back before paint, then
 * returned. The added element is shown while measuring, even if it was hidden.
 * Re-measured on window resize, when the banner is first laid out or resized (it
 * can mount inside a container that isn't displayed yet), and when `renderedText`
 * changes (undefined while the banner isn't rendered).
 *
 * Returns undefined until measured, or while the banner is hidden.
 */
export function useFitTextToViewport(
  bannerRef: RefObject<HTMLElement>,
  textRef: RefObject<HTMLElement>,
  addedRef: RefObject<HTMLElement>,
  renderedText: string | undefined,
): FittedBannerText | undefined {
  const [fit, setFit] = useState<FittedBannerText | undefined>(undefined);
  const update = useCallback((next: FittedBannerText | undefined) => {
    setFit(current => (isSameFit(current, next) ? current : next));
  }, []);

  const measure = useCallback(() => {
    const banner = bannerRef.current;
    const label = textRef.current;
    const added = addedRef.current;
    const root = document?.documentElement;
    if (!banner || !label || !added || !root || !root.clientWidth || !banner.offsetParent) {
      update(undefined);
      return;
    }

    const previousLabelMaxWidth = label.style.maxWidth;
    const previousAddedDisplay = added.style.display;
    const tryWidth = (width: number | "none") => {
      label.style.maxWidth = width === "none" ? "none" : `${width}px`;
    };
    const showAdded = (show: boolean) => {
      added.style.display = show ? "" : "none";
    };
    const overflow = () => Math.max(0, root.scrollWidth - root.clientWidth);

    showAdded(true);
    const textWidth = label.scrollWidth;
    // scrollWidth is rounded and may be a fraction under the text's real width, so
    // allow 1px more when showing the full text, or it ellipsizes the last glyph.
    const fullTextWidth = textWidth + 1;
    const gap = parseFloat(window?.getComputedStyle(banner).columnGap ?? "") || 0;
    const addedWidth = added.getBoundingClientRect().width + gap;

    // 1. As wide as the banner was without the added element.
    let width = textWidth - addedWidth;
    let addedFits = true;
    if (width < MIN_FITTED_TEXT_WIDTH) {
      // Short copy: the added element only fits by widening the banner. Allow that
      // only if it doesn't overflow the page more than the banner without it.
      showAdded(false);
      tryWidth("none");
      const overflowWithout = overflow();
      showAdded(true);
      width = MIN_FITTED_TEXT_WIDTH;
      tryWidth(width);
      addedFits = overflow() <= overflowWithout;
    }

    if (addedFits) {
      tryWidth(width);

      // 2. Grow into free space, backing off by any overflow it causes.
      if (overflow() === 0 && width < fullTextWidth) {
        tryWidth(fullTextWidth);
        width = Math.max(width, fullTextWidth - overflow());
        tryWidth(width);
      }

      // 3. Keep the banner inside the viewport. The label's left edge doesn't
      // depend on its own width once the row overflows, so this is stable.
      const bannerRect = banner.getBoundingClientRect();
      const labelRect = label.getBoundingClientRect();
      const trailingWidth = bannerRect.right - labelRect.right;
      const labelLeft = labelRect.left + (window?.scrollX ?? 0);
      const viewportFit = root.clientWidth - VIEWPORT_EDGE_MARGIN - labelLeft - trailingWidth;
      width = Math.max(MIN_FITTED_TEXT_WIDTH, Math.floor(Math.min(width, viewportFit)));
    }

    label.style.maxWidth = previousLabelMaxWidth;
    added.style.display = previousAddedDisplay;
    update(addedFits ? { textMaxWidth: width, addedFits } : { addedFits });
  }, [bannerRef, textRef, addedRef, update]);

  useLayoutEffect(() => {
    measure();
  }, [measure, renderedText]);

  useLayoutEffect(() => {
    window?.addEventListener("resize", measure);
    return () => window?.removeEventListener("resize", measure);
  }, [measure]);

  // Applying the result resizes the banner and calls this again, but the result is
  // the same, so the update is skipped.
  useLayoutEffect(() => {
    const banner = bannerRef.current;
    const ResizeObserverCtor = window?.ResizeObserver;
    if (!banner || !ResizeObserverCtor) {
      return undefined;
    }
    const observer = new ResizeObserverCtor(measure);
    observer.observe(banner);
    return () => observer.disconnect();
  }, [bannerRef, measure, renderedText]);

  return fit;
}

export default useFitTextToViewport;
