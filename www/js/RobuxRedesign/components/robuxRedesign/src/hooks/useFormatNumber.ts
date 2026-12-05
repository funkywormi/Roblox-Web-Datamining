import { useCallback } from "react";
import { formatNumber } from "@rbx/core-scripts/format/number";
import { useLocale } from "@rbx/www-common/i18n";

// The provider's locale, not the document's: on Next.js the server has no document, so this keeps
// the server-rendered number the same as the client's.
export function useFormatNumber(): (value: number) => string {
  const locale = useLocale();
  return useCallback((value: number) => formatNumber(value, locale), [locale]);
}
