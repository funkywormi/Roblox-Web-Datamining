import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@rbx/foundation-ui";
import { THUMBNAIL_PENDING } from "./pendingPoll";
import { resolveIncludeBackground } from "./headshotBackground";
import {
  logMeasurement,
  metricThumbnailType,
  shouldSampleMeasurement,
} from "./thumbnailMeasurement";
import { getThumbnail2dQueryOptions, type Thumbnail2dQueryParams } from "./thumbnail2dQuery";
import type { ResolvedThumbnail } from "./types";
import "./thumbnailContainer.css";
import "./thumbnailStatus.css";

// Status placeholder class (styled by thumbnailStatus.css); "" when the image is ready or loading.
// An image the API returns for these states is drawn over the placeholder, as .NET does.
const statusClass = (data: ResolvedThumbnail | undefined, isError: boolean, error: unknown) => {
  if (data?.state === "Blocked") return "icon-blocked";
  if (data?.state === "InReview") return "icon-in-review";
  if (data?.state === "Error") return "icon-broken";
  if (isError) return error === THUMBNAIL_PENDING ? "icon-pending" : "icon-broken";
  return "";
};

export type Thumbnail2dProps = Thumbnail2dQueryParams & {
  altName?: string;
  imgClassName?: string;
  containerClassName?: string;
  onLoad?: () => void;
};

// Renders a 2D asset/bundle thumbnail from the thumbnails `/v1/batch` endpoint. A `QueryClientProvider` ancestor is required.
const Thumbnail2d = ({
  targetId,
  type,
  size,
  format,
  version,
  headShape,
  includeBackground: includeBackgroundProp,
  includeProfileFrame,
  altName = "",
  imgClassName = "",
  containerClassName = "",
  onLoad,
}: Thumbnail2dProps) => {
  // Per-request timing/poll tracking for the load metrics fired below.
  const startRef = useRef(Date.now());
  const loggedRef = useRef(false);
  const loadLoggedRef = useRef(false);
  const includeBackground = resolveIncludeBackground(type, includeBackgroundProp);

  // A tile that mounts on cached data (including a prefetch) waited for nothing, so it reports no
  // retries. Polls are the failureCount increases this tile saw, not the value on its first render.
  const waitedForFetchRef = useRef(false);
  const pendingPollsRef = useRef(0);
  const lastFailureCountRef = useRef<number | undefined>(undefined);

  const { data, isError, error, isPending, isLoading, failureCount } = useQuery(
    getThumbnail2dQueryOptions({
      type,
      targetId,
      size,
      format,
      version,
      headShape,
      includeBackground,
      includeProfileFrame,
    }),
  );
  const hasData = data !== undefined;

  // Reset per-request tracking when the thumbnail identity changes.
  useEffect(() => {
    startRef.current = Date.now();
    loggedRef.current = false;
    loadLoggedRef.current = false;
    waitedForFetchRef.current = false;
    pendingPollsRef.current = 0;
    lastFailureCountRef.current = undefined;
  }, [type, targetId, size, format, version, headShape, includeBackground, includeProfileFrame]);

  // Runs after the reset above, so a new identity takes its first failureCount as the baseline. That
  // value can belong to a fetch the tile never waited on: polls that ran before it mounted, or, on
  // react-query v4, a previous fetch's failures. failureCount resets to 0 when data arrives.
  useEffect(() => {
    if (!hasData) {
      waitedForFetchRef.current = true;
    }
    const lastFailureCount = lastFailureCountRef.current;
    if (lastFailureCount !== undefined && failureCount > lastFailureCount) {
      pendingPollsRef.current += failureCount - lastFailureCount;
    }
    lastFailureCountRef.current = failureCount;
  }, [
    hasData,
    failureCount,
    type,
    targetId,
    size,
    format,
    version,
    headShape,
    includeBackground,
    includeProfileFrame,
  ]);

  // Fire the timeout measurement once per request (react-query v5 has no onError callback).
  useEffect(() => {
    if (loggedRef.current || !isError || error !== THUMBNAIL_PENDING) {
      return;
    }
    loggedRef.current = true;
    if (shouldSampleMeasurement()) {
      logMeasurement("ThumbnailTimeoutWebapp", { ThumbnailType: metricThumbnailType(type) });
    }
  }, [isError, error, type]);

  const handleLoad = () => {
    if (!loadLoggedRef.current && data?.state === "Completed") {
      loadLoggedRef.current = true;
      // A tile that mounted on a prefetched result timed only the image download and waited on no
      // polls, so reporting it would make load times look better than other loads. A tile that
      // joined the prefetch while it was in flight did wait, so it still reports.
      const mountedOnPrefetch = data.prefetched === true && !waitedForFetchRef.current;
      if (!mountedOnPrefetch) {
        const thumbnailType = metricThumbnailType(type);
        const retries = waitedForFetchRef.current
          ? pendingPollsRef.current + (data.transportRetries ?? 0)
          : 0;
        logMeasurement("ThumbnailLoadDurationWebapp", {
          Status: "Success",
          ThumbnailType: thumbnailType,
          Value: String(Date.now() - startRef.current),
        });
        logMeasurement(
          retries === 0 ? "ThumbnailNoRetrySuccessWebapp" : "ThumbnailRetryWebapp",
          retries === 0
            ? { ThumbnailType: thumbnailType }
            : { ThumbnailType: thumbnailType, Value: String(retries) },
        );
      }
    }
    onLoad?.();
  };

  const imageUrl = data?.imageUrl ?? null;
  const stateClass = statusClass(data, isError, error);
  // isPending is react-query v5; v4 exposes the same state as isLoading. The v5 dev types don't
  // express that isPending is undefined under a v4 host, so the nullish check reads as unnecessary.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- undefined on react-query v4
  const showSkeleton = isPending ?? isLoading;

  const wrapperClass = [
    "thumbnail-2d-container float-left overflow-hidden",
    containerClassName,
    stateClass,
    showSkeleton && "thumbnail-2d-loading",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={wrapperClass}>
      {showSkeleton && (
        <Skeleton
          className="thumbnail-2d-skeleton"
          variant="Rectangle"
          width="100%"
          height="100%"
        />
      )}
      {imageUrl != null && imageUrl !== "" && (
        <img
          className={["size-full", imgClassName].filter(Boolean).join(" ")}
          src={imageUrl}
          alt={altName}
          onLoad={handleLoad}
        />
      )}
    </span>
  );
};

export default Thumbnail2d;
