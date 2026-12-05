const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/**
 * A drop's countdown. `format` carries `{days}`, `{hours}` and `{minutes}` placeholders, and
 * `fallback` is what the server wants shown when a day or more is left, such as "In 2 days".
 */
export type PlusDaysCountdown = {
  /** When the countdown ends, in ms: a current drop's end or an upcoming drop's start. */
  targetMs?: number;
  format?: string;
  fallback?: string;
};

/**
 * Fills the countdown for `nowMs`. `{hours}` is whole hours and `{minutes}` is the minutes left
 * in that hour, both rounded down, so "Ends in {hours}h {minutes}m" reads "Ends in 6h 20m".
 * Returns the fallback when a day or more is left, so the label never reads "In 0 days". Once the
 * target has passed the label is empty until the next response reclassifies the drop.
 */
export const formatCountdown = (
  countdown: PlusDaysCountdown | undefined,
  nowMs: number,
): string | undefined => {
  if (!countdown) {
    return undefined;
  }
  const { format, fallback, targetMs } = countdown;
  if (targetMs != null && targetMs <= nowMs) {
    return undefined;
  }
  if (!format || targetMs == null || targetMs - nowMs >= DAY_MS) {
    return fallback;
  }
  const remaining = targetMs - nowMs;
  const totalMinutes = Math.floor(remaining / MINUTE_MS);
  return format
    .replace("{days}", String(Math.floor(remaining / DAY_MS)))
    .replace("{hours}", String(Math.floor(totalMinutes / 60)))
    .replace("{minutes}", String(totalMinutes % 60));
};

/**
 * The soonest moment the page should refetch: a countdown's target, or one hour before it, when
 * the server switches the label from hours to minutes. Undefined when every target has passed.
 */
export const nextCountdownRefresh = (
  countdowns: (PlusDaysCountdown | undefined)[],
  nowMs: number,
): number | undefined => {
  let next: number | undefined;
  const consider = (mark: number) => {
    if (mark > nowMs && (next === undefined || mark < next)) {
      next = mark;
    }
  };
  for (const countdown of countdowns) {
    const target = countdown?.targetMs;
    if (target == null) {
      continue;
    }
    consider(target);
    consider(target - HOUR_MS);
  }
  return next;
};

/** The soonest countdown target after `nowMs`, or undefined when every target has passed. */
export const nextCountdownTarget = (
  countdowns: (PlusDaysCountdown | undefined)[],
  nowMs: number,
): number | undefined => {
  let next: number | undefined;
  for (const countdown of countdowns) {
    const target = countdown?.targetMs;
    if (target != null && target > nowMs && (next === undefined || target < next)) {
      next = target;
    }
  }
  return next;
};
