import { useEffect, useRef } from "react";
import { observeVisibility } from "@rbx/core-lib/element-visibility";

const IMPRESSION_VISIBILITY_THRESHOLD = 0.5;

const usePlayOnWebImpression = (
  button: HTMLButtonElement | null,
  universeId: string,
  reportImpression: () => void,
): void => {
  const hasFiredRef = useRef(false);

  useEffect(() => {
    hasFiredRef.current = false;
  }, [universeId]);

  useEffect(() => {
    if (!button || hasFiredRef.current) {
      return undefined;
    }

    const disconnect = observeVisibility(
      { element: button, threshold: IMPRESSION_VISIBILITY_THRESHOLD },
      (isVisible, observer) => {
        if (isVisible && !hasFiredRef.current) {
          hasFiredRef.current = true;
          reportImpression();
          observer.disconnect();
        }
      },
    );

    return disconnect;
  }, [button, universeId, reportImpression]);
};

export default usePlayOnWebImpression;
