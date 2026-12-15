import { useEffect, useState } from "react";
import { window } from "@rbx/core-lib/browser";

const matches = (query: string): boolean => window?.matchMedia(query).matches ?? false;

// Starts as false and reads the query in an effect, so the first render is the same on the
// server and in the browser (no hydration mismatch on Next.js). The page shows its loading state
// until data arrives through effects, so the layout never renders before the first read.
const useMediaQuery = (query: string): boolean => {
  const [isMatch, setIsMatch] = useState(false);

  useEffect(() => {
    const handleWindowResize = () => {
      setIsMatch(matches(query));
    };
    handleWindowResize();
    window?.addEventListener("resize", handleWindowResize);
    return () => {
      window?.removeEventListener("resize", handleWindowResize);
    };
  }, [query]);

  return isMatch;
};

export default useMediaQuery;
