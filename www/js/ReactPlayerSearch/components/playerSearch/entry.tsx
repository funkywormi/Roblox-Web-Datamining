import { QueryClientProvider } from "@tanstack/react-query";
import ready from "@rbx/core-scripts/util/ready";
import resolveWebAppContainer from "@rbx/core-scripts/util/web-app-container";
import { queryClient, renderWithErrorBoundary, TranslationProvider } from "@rbx/core-scripts/react";
import type { Namespace } from "@rbx/www-common/i18n";
import { TranslationProviderSCC } from "@rbx/www-common/i18n/scc";
import App from "./src/App";
import { translations } from "./component.json";
import "./src/main.css";

// eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- CI narrows Namespace; component.json is always valid
const namespaces = translations as unknown as readonly Namespace[];

ready(() => {
  renderWithErrorBoundary(
    <TranslationProvider config={translations}>
      <TranslationProviderSCC namespaces={namespaces}>
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </TranslationProviderSCC>
    </TranslationProvider>,
    resolveWebAppContainer(
      "react-player-search-web-app",
      "player-search-web-app",
      "player-search-container",
    ),
  );
});
