import { useEffect, useState } from "react";
import { getShowPersonalizedRecommendationsEntryPoint } from "../services/guacService";

/** False while loading and when the app-policy read fails. */
export const useShowPersonalizedRecommendationsEntryPoint = (): boolean => {
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    let isMounted = true;

    getShowPersonalizedRecommendationsEntryPoint()
      .then(result => {
        if (isMounted) {
          setShouldShow(result);
        }
      })
      .catch(() => {
        if (isMounted) {
          setShouldShow(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return shouldShow;
};
