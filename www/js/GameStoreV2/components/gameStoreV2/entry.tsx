import { QueryClientProvider } from "@tanstack/react-query";
import ready from "@rbx/core-scripts/util/ready";
import { queryClient, renderWithErrorBoundary } from "@rbx/core-scripts/react";
import { GameStoreV2, StoreErrorBoundary } from "@rbx/discovery-common";
import { TranslationProviderSCC } from "@rbx/www-common/i18n/scc";
import GameSubscriptions from "./src/GameSubscriptions";
import whenTabOpens from "./src/whenTabOpens";
import "./src/main.css";

// Namespaces read through useTranslations; component.json must list them too so .NET seeds them.
const sccNamespaces = ["Feature.AccountSettings", "Feature.GamePass", "CommonUI.Messages"] as const;

ready(() => {
  // The subsite only renders this container in the IXP treatment (isGameStoreV2Enabled).
  const container = document.getElementById("game-store-v2-container");
  const universeId = Number(container?.dataset.universeId);
  if (!container || !(universeId > 0)) {
    return;
  }

  // Mounts when the Store tab opens, like the legacy pass loader, so it only fetches then.
  whenTabOpens(container.dataset.loadOnTab, () => {
    // Each tree gets its own boundary, like control's separate bundles, so a crash in one keeps the other.
    renderWithErrorBoundary(
      <QueryClientProvider client={queryClient}>
        <TranslationProviderSCC namespaces={sccNamespaces}>
          <StoreErrorBoundary>
            <GameSubscriptions />
          </StoreErrorBoundary>
          <StoreErrorBoundary>
            <GameStoreV2 universeId={universeId} />
          </StoreErrorBoundary>
        </TranslationProviderSCC>
      </QueryClientProvider>,
      container,
    );
  });
});
