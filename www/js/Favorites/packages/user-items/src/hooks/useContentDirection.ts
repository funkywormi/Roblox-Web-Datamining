import { window } from "@rbx/core-lib/browser";

export type ContentDirection = "ltr" | "rtl";

export const readContentDirection = (element: Element | null): ContentDirection =>
  element && window?.getComputedStyle(element).direction === "rtl" ? "rtl" : "ltr";
