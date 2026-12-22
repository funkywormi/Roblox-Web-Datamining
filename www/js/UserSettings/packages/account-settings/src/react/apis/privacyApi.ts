import { FullTagDescription } from "@reduxjs/toolkit/dist/query/endpointDefinitions";
import { ChallengeAbandonedError } from "@rbx/user-settings";
import baseApi from "./common/baseApi";
import ApiCacheTag from "./common/cacheTagEnum";
import { TForgetUserRequest } from "../../types/accountInformationTypes";
import { TBaseQueryArgs } from "./common/httpServiceBaseQueryFn";
import { TGetAccessRequestsRequest, TAccessRequestsResponse } from "../../types/privacyTypes";
import {
  getAccessRequestsUrl,
  getForgetUserUrl,
  getRequestDataUrl,
} from "../userSettings/constants/urlConstants";

export type TDataRequestUserRequest = {
  userId: number;
  // Optional data groups to add. Leave empty for the standard request.
  bundles?: string[];
};

// The server's max page: one page then holds any user's 6 months of requests.
const accessRequestsPageSize = 100;

const getAccessRequestsCacheTag = (userId: number): FullTagDescription<ApiCacheTag> => ({
  type: ApiCacheTag.AccessRequests,
  id: userId,
});

export const privacyApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    forgetUser: builder.mutation<Promise<unknown>, TForgetUserRequest>({
      query: (request: TForgetUserRequest): TBaseQueryArgs => ({
        url: getForgetUserUrl(request.userId),
      }),
      transformErrorResponse: (err: unknown): unknown => {
        if (err === ChallengeAbandonedError) {
          return ChallengeAbandonedError;
        }
        return err;
      },
    }),
    requestUserData: builder.mutation<Promise<unknown>, TDataRequestUserRequest>({
      query: (request: TDataRequestUserRequest): TBaseQueryArgs => ({
        url: getRequestDataUrl(request.userId),
        // No body keeps the standard request exactly as it was before groups existed.
        ...(request.bundles?.length ? { postBody: { bundles: request.bundles } } : {}),
      }),
      invalidatesTags: (_result, _error, { userId }) => [getAccessRequestsCacheTag(userId)],
    }),
    getAccessRequests: builder.query<TAccessRequestsResponse, TGetAccessRequestsRequest>({
      query: ({ userId, pageSize, pageToken }: TGetAccessRequestsRequest): TBaseQueryArgs => ({
        url: getAccessRequestsUrl(userId),
        queryParams: {
          page_size: pageSize ?? accessRequestsPageSize,
          ...(pageToken ? { page_token: pageToken } : {}),
        },
      }),
      providesTags: (_result, _error, { userId }) => [getAccessRequestsCacheTag(userId)],
    }),
  }),
});

export const { useForgetUserMutation, useRequestUserDataMutation, useGetAccessRequestsQuery } =
  privacyApi;
