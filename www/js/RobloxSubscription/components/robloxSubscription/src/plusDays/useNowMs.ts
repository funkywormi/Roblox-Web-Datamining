import { useEffect, useState } from "react";

/** The current time in ms, refreshed on an interval so countdown labels keep moving. */
export const useNowMs = (intervalMs: number): number => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [intervalMs]);

  return nowMs;
};
