import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import { authenticatedUser } from "header-scripts";
import { trackCounter } from "../../../observability";
import { privateServersApi } from "../services/privateServerServices";
import type { MyPrivateServerResponse } from "../types/privateServerTypes";
import { mapPrivateServerV2ToResponse } from "../utils/privateServersV2Utils";
import { privateServerKeys } from "./constants";

const SINGLE_PAGE_SIZE = 100;
const MAX_CALLS = 100; // To prevent infinite looping; very generous limit of 10k private servers

const getMyPrivateServersV2Page = async (userId: number, pageToken?: string) => {
  const response = await privateServersApi.privateServersListUserPrivateServers({
    userId,
    pageSize: SINGLE_PAGE_SIZE,
    pageToken,
  });
  return {
    servers: response.privateServers.map(mapPrivateServerV2ToResponse),
    nextPageToken: response.nextPageToken,
  };
};

export const getAllPrivateServers = async (): Promise<MyPrivateServerResponse[]> => {
  const userId = authenticatedUser.id;
  if (!userId) {
    return [];
  }
  trackCounter("ListPrivateServerSubscriptionsCalled");

  let page = await getMyPrivateServersV2Page(userId);
  const fullList = [...page.servers];
  for (let i = 1; i < MAX_CALLS && page.nextPageToken; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    page = await getMyPrivateServersV2Page(userId, page.nextPageToken);
    fullList.push(...page.servers);
  }

  trackCounter("ListPrivateServerSubscriptionsSucceeded");
  return fullList;
};

type AllPrivateServersResponse = Awaited<ReturnType<typeof getAllPrivateServers>>;

type Options<TData = AllPrivateServersResponse> = Omit<
  UseQueryOptions<AllPrivateServersResponse, Error, TData>,
  "queryKey" | "queryFn"
>;

export function useGetAllPrivateServers(options: Options = {}) {
  return useQuery<AllPrivateServersResponse, Error>({
    queryKey: privateServerKeys.all(),
    queryFn: () => getAllPrivateServers(),
    // Do not retry - fetching all private servers can potentially be a lot of network requests
    retry: false,
    ...options,
  });
}
