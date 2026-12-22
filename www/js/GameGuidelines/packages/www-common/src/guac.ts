import type { ZodMiniType } from "zod/mini";
import environmentUrls from "@rbx/environment-urls";
import type { AsyncResult } from "@rbx/core-lib";
import * as http from "@rbx/core-lib/http";
import { type IntoSearchParams, Url } from "@rbx/core-lib/url";

// Reads a guac (Universal App Configuration) bundle. Replaces `callBehaviour` from
// `@rbx/core-scripts/guac`, which needs the www-nextjs http shim on Next.js and doesn't check the
// response.

export const getGuacBundleUrl = (name: string, searchParams?: IntoSearchParams): Url => {
  const url = Url.parse(environmentUrls.apiGatewayUrl)
    .getOrThrow()
    .withPath(`/guac-v2/v1/bundles/${encodeURIComponent(name)}`);
  return searchParams ? url.withSearchParams(searchParams) : url;
};

export const getGuacBundle = <T>(
  name: string,
  schema: ZodMiniType<T>,
  searchParams?: IntoSearchParams,
): AsyncResult<T, http.FetchJsonError<T>> =>
  http.get(getGuacBundleUrl(name, searchParams), schema, { credentials: "include" });
