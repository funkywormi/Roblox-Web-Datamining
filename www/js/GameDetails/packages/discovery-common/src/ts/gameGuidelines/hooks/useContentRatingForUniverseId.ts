import { useQuery } from "@tanstack/react-query";
import * as z from "zod/mini";
import * as http from "@rbx/core-scripts/http";
import { getGuacBundle } from "@rbx/www-common/guac";
import { getRobloxLocale } from "@rbx/www-common/intl";
import { useCurrentUser } from "@rbx/www-common/user";
import urlConstants from "../constants/urlConstants";
import type { ContentRating, DisplayRating, GetRatingDisplayResponse } from "../types";

const accountSettingsUiPolicySchema = z.object({
  isIarcAgeRatingEnabled: z.optional(z.boolean()),
});

export const useIarcAgeRatingPolicy = (
  enabled = true,
): {
  isIarcAgeRatingEnabled: boolean;
  isLoading: boolean;
} => {
  const userId = useCurrentUser()?.id;
  const isQueryEnabled = enabled && Boolean(userId);
  const { data, isLoading } = useQuery({
    queryKey: ["discovery-common/game-guidelines/account-settings-ui", userId],
    queryFn: () => getGuacBundle("account-settings-ui", accountSettingsUiPolicySchema).getOrThrow(),
    select: policy => policy?.isIarcAgeRatingEnabled === true,
    enabled: isQueryEnabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    isIarcAgeRatingEnabled: data ?? false,
    isLoading: isQueryEnabled && isLoading,
  };
};

export const getContentRating = (
  data: DisplayRating | null | undefined,
): ContentRating | undefined => {
  const title = data?.rating?.trim();
  const isRatingAuthority = data?.sourceType === "RATING_SOURCE_TYPE_RA" || data?.sourceType === 1;
  if (!isRatingAuthority || !title) {
    return undefined;
  }

  const authority = data?.source?.trim();
  const description = [
    ...(data?.localizedDescriptorStrings ?? []),
    ...(data?.iarc?.interactiveElementsStrings ?? []),
  ]
    .map(text => text.trim())
    .filter(Boolean)
    .join(", ");

  return {
    title,
    description: description || undefined,
    iconContentId: data?.minimizedIconVariant?.contentId,
    iconAlt: authority ? `${authority} ${title}` : title,
    iconAspectRatio: data?.minimizedIconVariant?.aspectRatio,
  };
};

const useContentRatingForUniverseId = (
  universeId: string,
  enabled = true,
): {
  contentRating: ContentRating | undefined;
  isLoading: boolean;
} => {
  const locale = getRobloxLocale();
  const userId = useCurrentUser()?.id;
  const isQueryEnabled = enabled && Boolean(universeId);
  const { data, isLoading } = useQuery({
    queryKey: ["contentRating", universeId, userId, locale],
    queryFn: async () => {
      const { data: response } = await http.post<GetRatingDisplayResponse>(
        {
          url: urlConstants.getExperienceRatingDisplayUrl(),
          withCredentials: true,
          timeout: 5000,
        },
        { universeId },
      );
      return response;
    },
    select: response => getContentRating(response?.displayRating),
    enabled: isQueryEnabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    contentRating: data,
    isLoading: isQueryEnabled && isLoading,
  };
};

export default useContentRatingForUniverseId;
