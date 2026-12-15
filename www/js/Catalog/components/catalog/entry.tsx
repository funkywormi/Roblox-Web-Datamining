import "./src/main.css";
import React from "react";
import ready from "@rbx/core-scripts/util/ready";
import { render } from "react-dom";
import { BrowserRouter } from "react-router-dom";
import { TranslationProviderSCC } from "@rbx/www-common/i18n/scc";
import type { Namespace } from "@rbx/www-common/i18n";
import CatalogPageContainer from "@rbx/catalog/catalog/containers/CatalogPageContainer";
import AngularToReactPurchaseHandoffContainer from "@rbx/catalog/angularToReactPurchaseHandoff/containers/AngularToReactPurchaseHandoffContainer";
import "@rbx/catalog/css/catalog/catalog.scss";

// Carried over from shoppingCartEntry.tsx and AngularToReactPurchaseHandoffEntry.tsx, which the
// Catalog SCC shipped as second and third bundles. A workspace component supports only one entry,
// so the three are merged; all three bundles were always deployed together by this same SCC.
import "@rbx/catalog/shoppingCart/utils/cartBtnMounter";
import "@rbx/catalog/shoppingCart/components/AddToCartButton";
import "@rbx/catalog/shoppingCart/components/ShoppingCartModal";
import "@rbx/catalog/shoppingCart/services/cartService";
import "@rbx/catalog/shoppingCart/constants/urlConfigs";
import "@rbx/catalog/shoppingCart/constants/types";
import "@rbx/catalog/css/shoppingCart/shoppingCart.scss";
import "@rbx/catalog/css/shoppingCart/shoppingCartButton.scss";
import "@rbx/catalog/css/itemDetailsThumbnail/itemDetailsThumbnail.scss";
import "@rbx/catalog/css/itemDetailsThumbnail/iconAnimations.scss";
import { translations as rawTranslations } from "./component.json";

// The Personalized recommendations menu reads its label through @rbx/www-common/i18n, which needs
// this provider; the catalog's own strings still go through the legacy provider.
// eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- CI narrows Namespace; component.json is always valid
const translations = rawTranslations as unknown as readonly Namespace[];

const ENTRY_ID = "catalog-react-container";
const PURCHASE_HANDOFF_ID = "angular-react-purchase-handoff";

function renderCatalogContainer(): void {
  const containerElement = document.getElementById(ENTRY_ID);
  if (containerElement) {
    render(
      <TranslationProviderSCC namespaces={translations}>
        <BrowserRouter>
          <CatalogPageContainer />
        </BrowserRouter>
      </TranslationProviderSCC>,
      containerElement,
    );
  }
}

function renderPurchaseHandoff() {
  const containerElement = document.getElementById(PURCHASE_HANDOFF_ID);
  if (containerElement) {
    render(
      <AngularToReactPurchaseHandoffContainer
        identifier={containerElement.getAttribute("data-identifier")}
      />,
      containerElement,
    );
  } else {
    window.requestAnimationFrame(renderPurchaseHandoff);
  }
}

ready(() => {
  renderCatalogContainer();
  renderPurchaseHandoff();
});
