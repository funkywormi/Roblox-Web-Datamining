import { useMemo } from "react";
import type { TranslateFunction } from "@rbx/core-scripts/react";
import type { SduiEntryPointMessages } from "@rbx/sdui-core/client";

export function useSearchResultsStatusMessages(
  translate?: TranslateFunction,
): SduiEntryPointMessages {
  return useMemo(() => {
    const translateWithFallback = (key: string, fallback: string): string => {
      const translated = translate?.(key);
      return translated == null || translated === "" || translated === key ? fallback : translated;
    };
    return {
      loadingAriaLabel: translateWithFallback("Label.Loading", "Loading"),
      errorTitle: translateWithFallback("Response.SomethingWentWrong", "Something went wrong"),
      retryLabel: translateWithFallback("Action.Retry", "Retry"),
      errorDescription: translateWithFallback("Label.ApiError", "Please try again later."),
    };
  }, [translate]);
}
