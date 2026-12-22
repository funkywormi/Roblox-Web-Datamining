import { Configuration, ExperienceStoreApiApi } from "@rbx/client-experience-store-api/v1";
import environmentUrls from "@rbx/environment-urls";

const configuration = new Configuration({
  basePath: `${environmentUrls.apiGatewayUrl}/experience-store`,
  credentials: "include",
});

export const experienceStoreApi = new ExperienceStoreApiApi(configuration);
