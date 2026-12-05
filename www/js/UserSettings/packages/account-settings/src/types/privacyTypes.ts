import SeamlessVoiceStatus from "../enums/SeamlessVoiceStatus";

export type TVoiceSettingsBody = {
  isVerifiedForVoice: boolean;
  isUserOptIn: boolean;
  isVoiceChatEnabled: boolean;
  isOptInDisabled: boolean;
  isAvatarVideoOptIn: boolean;
  isAvatarVideoEnabled: boolean;
  isAvatarVideoOptInDisabled: boolean;
  isAvatarVideoEligible: boolean;
  isBanned: boolean;
  seamlessVoiceStatus: SeamlessVoiceStatus;
  allowVoiceDataUsage: boolean;
};

export enum BlockedUserFilterType {
  All = "all",
  Child = "child",
  Parent = "parent",
}

export type TBlockedUsersResponse = {
  data: TBlockedUsersBody;
  error: string;
};

export enum TBlockManagerType {
  Parent = "Parent",
  Blocker = "Blocker",
  Unspecified = "Unspecified",
}

export type TUnblockUserRequest = {
  blockedUser: TBlockedUser;
  ignoreBlockManagerType: boolean;
};

export type TBlockedUser = {
  blockedUserId: number;
  blockManagerType: TBlockManagerType;
};

export type TBlockedUsersBody = {
  cursor: string;
  blockedUsers: TBlockedUser[];
};

export type TBlockedUsersProps = {
  cursor?: string;
  childUserId?: number;
  count?: number;
  managerTypeFilter?: TBlockManagerType;
};

export type TGetBlockedExperiencesRequest = {
  limit?: number;
  offset?: number;
  targetUserId: number;
};

export type TBlockedExperience = {
  universeId: number;
  actorType: TBlockManagerType;
};

export type TBlockedExperiencesResponse = {
  blockedExperiences: TBlockedExperience[];
};

export type TApprovedExperience = {
  universeId: number;
};

export type TApprovedExperiencesResponse = {
  approvedExperiences: TApprovedExperience[];
};

export type TGetApprovedExperiencesRequest = {
  limit?: number;
  offset?: number;
  targetUserId: number;
};

export type BlockedUsersQueryParams = {
  cursor: string;
  count: number;
  childUserId?: number;
  managerTypeFilter?: TBlockManagerType;
};

export type TGetAccessRequestsRequest = {
  userId: number;
  pageSize?: number;
  pageToken?: string;
};

// UPR's public API is snake_case, so these mirror the wire shape instead of this package's camelCase.
export type TAccessRequest = {
  id: string;
  create_time: string;
  // Only set once the request is COMPLETE or EXPIRED.
  expires_at?: string;
  // SUBMITTED, IN_PROGRESS, COMPLETE or EXPIRED today; the server may add more.
  state: string;
  bundles: string[];
};

export type TAccessRequestsResponse = {
  access_requests: TAccessRequest[];
  next_page_token?: string;
  // Optional data groups the user can add. Never includes the standard packet; empty means no picker.
  offered_bundles: string[];
};
