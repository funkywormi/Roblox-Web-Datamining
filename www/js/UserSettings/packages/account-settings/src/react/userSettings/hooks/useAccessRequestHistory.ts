import { useEffect, useState } from "react";
import { TAccessRequest } from "../../../types/privacyTypes";
import { useGetAccessRequestsQuery } from "../../apis/privacyApi";

type TAccessRequestHistory =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  // The server has the history turned off: there is nothing to retry.
  | { status: "off" }
  | { status: "ready"; accessRequests: TAccessRequest[] }
  // The server sent a token, so this page isn't the whole history (a slow store stops early).
  | { status: "partial"; accessRequests: TAccessRequest[]; retry: () => void };

/**
 * Reads the user's request history in one page, with the same query as the selection page so
 * moving between them reads once. One page holds a user's 6 months of requests.
 */
const useAccessRequestHistory = (userId: number): TAccessRequestHistory => {
  const { data, isFetching, isError, error, refetch } = useGetAccessRequestsQuery({ userId });

  const isOff =
    isError && !isFetching && (error as { status?: number } | undefined)?.status === 404;
  // A submit refetches the history. Stay off while that runs, so the page doesn't switch to the
  // history layout in between; the next finished read decides again.
  const [wasOff, setWasOff] = useState(false);
  useEffect(() => {
    if (isOff) {
      setWasOff(true);
    } else if (!isFetching) {
      setWasOff(false);
    }
  }, [isOff, isFetching]);

  const retry = () => {
    refetch().catch(() => undefined);
  };

  if (isOff || (wasOff && isFetching)) {
    return { status: "off" };
  }
  // Rows cached from an earlier read are out of date, so show the error, never them: an old empty
  // page would say "no requests" after a submit.
  if (isError && !isFetching) {
    return { status: "error", retry };
  }
  // A refetch is running, as after a submit: the cached rows may be missing the new request.
  if (!data || isFetching) {
    return { status: "loading" };
  }
  if (data.next_page_token) {
    return { status: "partial", accessRequests: data.access_requests, retry };
  }
  return { status: "ready", accessRequests: data.access_requests };
};

export default useAccessRequestHistory;
