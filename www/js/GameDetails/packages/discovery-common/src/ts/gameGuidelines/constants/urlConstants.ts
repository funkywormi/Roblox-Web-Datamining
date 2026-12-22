import environmentUrls from "@rbx/environment-urls";
import { getUrlWithLocale } from "@rbx/core-scripts/util/url";

const { apiGatewayUrl } = environmentUrls;

export default {
  getAssetTextFilterSettingsUrl: (universeId: string): string =>
    `${apiGatewayUrl}/asset-text-filter-settings/public/universe/${universeId}`,
  getExperienceRatingDisplayUrl: (): string =>
    `${apiGatewayUrl}/experience-guidelines-service/v2beta1/rating-display`,
  experienceGuidelinesPolicyPageUrl: (locale: string): string =>
    getUrlWithLocale("/info/age-recommendations-policy", locale),
};
