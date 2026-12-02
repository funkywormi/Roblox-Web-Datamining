import React from "react";
import { queryClient } from "@rbx/core-scripts/react";
import { QueryClientProvider } from "@tanstack/react-query";
import DeveloperProductsContainer from "./components/DeveloperProductsContainer";
import GamePassesPersonalizedRecommendationsMenu from "./personalizedRecommendations/GamePassesPersonalizedRecommendationsMenu";

export const GameStore = (): JSX.Element => {
  return (
    <QueryClientProvider client={queryClient}>
      <div id="rbx-developer-products" className="container-list game-dev-store game-passes">
        <DeveloperProductsContainer />
      </div>
      {/* Temporary: portals the menu into the server-rendered Game Passes header until
          GameStoreV2 moves passes into React. */}
      <GamePassesPersonalizedRecommendationsMenu />
    </QueryClientProvider>
  );
};

export default GameStore;
