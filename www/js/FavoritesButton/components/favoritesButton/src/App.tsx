import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  type WithTranslationsProps,
  withTranslations,
} from "@rbx/core-scripts/legacy/react-utilities";
import { translationConfig } from "./translation.config";
import FavoritesButtonContainer from "./containers/FavoritesButtonContainer";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

export function App({
  assetId,
  itemType,
  translate,
}: {
  assetId: number | string;
  itemType: string;
} & WithTranslationsProps): JSX.Element {
  return (
    <QueryClientProvider client={queryClient}>
      <FavoritesButtonContainer translate={translate} assetId={assetId} itemType={itemType} />
    </QueryClientProvider>
  );
}

export default withTranslations(App, translationConfig);
