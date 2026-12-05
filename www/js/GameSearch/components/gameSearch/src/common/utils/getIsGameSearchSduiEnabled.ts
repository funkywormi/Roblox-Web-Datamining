import { document as browserDocument } from "@rbx/core-lib/browser";

export function getIsGameSearchSduiEnabled(): boolean | undefined {
  const value = browserDocument
    ?.getElementById("games-search-page")
    ?.getAttribute("data-sdui-migration-enabled")
    ?.toLowerCase();
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}
