import ready from "@rbx/core-scripts/util/ready";
import { renderWithErrorBoundary, TranslationProvider } from "@rbx/core-scripts/react";
import { GameStore } from "@rbx/discovery-common";
import { TranslationProviderSCC } from "@rbx/www-common/i18n/scc";
import { translations } from "./component.json";
import "./src/gameStore.scss";
import "./src/main.css";

// Namespaces read through useTranslations; component.json must list them too so .NET seeds them.
const sccNamespaces = ["Feature.AccountSettings"] as const;

ready(() => {
  const container = document.getElementById("game-store-container");
  if (container) {
    renderWithErrorBoundary(
      <TranslationProvider config={translations}>
        <TranslationProviderSCC namespaces={sccNamespaces}>
          <GameStore />
        </TranslationProviderSCC>
      </TranslationProvider>,
      container,
    );
  }
});
