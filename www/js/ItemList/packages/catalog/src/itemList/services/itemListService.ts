import { type AxiosPromise } from "core-utilities";
import { get } from "@rbx/core-scripts/http";
import urlConfigs from "../constants/urlConfigs";

const itemListService = {
  getItemOwnership(userId: number, itemType: string, itemTargetId: number): AxiosPromise<boolean> {
    const urlConfig = {
      url: urlConfigs.getItemOwnershipUrl(userId, itemType, itemTargetId),
      retryable: true,
      withCredentials: true,
    };
    return get(urlConfig);
  },
};
export default itemListService;
