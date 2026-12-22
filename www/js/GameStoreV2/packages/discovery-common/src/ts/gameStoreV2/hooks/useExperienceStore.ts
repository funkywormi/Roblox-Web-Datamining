import { useQuery } from "@tanstack/react-query";
import { experienceStoreApi } from "../clients/experienceStore";

/** Ranked store sections for the universe. The ranking is fixed for the page view, so it isn't refetched. */
export const useExperienceStore = (universeId: number) => {
  return useQuery({
    queryKey: ["discovery-common/game-store-v2/store", universeId],
    queryFn: () => experienceStoreApi.experienceStoreApiGetExperienceStore({ universeId }),
    staleTime: Infinity,
    retry: false,
  });
};
