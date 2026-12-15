import './src/main.css';
import React, { ReactElement } from 'react';
import ready from '@rbx/core-scripts/util/ready';
import { renderWithErrorBoundary } from '@rbx/core-scripts/react';
import type { Namespace } from '@rbx/www-common/i18n';
import { TranslationProviderSCC } from '@rbx/www-common/i18n/scc';
import {
  rootElementId,
  rootElementLegacyId,
  groupConfigurePathname,
  groupConfigureLegacyPathname
} from './src/app.config';
import './src/css/transactions.css';
import App from './src/App';
import createGroupRevenueSummaryMount from './src/groupRevenueSummaryMount';
import createGroupTransactionsMount from './src/groupTransactionsMount';
import { translations } from './component.json';

// eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
const namespaces = translations as unknown as readonly Namespace[];

const withTranslations = (app: ReactElement) => (
  <TranslationProviderSCC namespaces={namespaces}>{app}</TranslationProviderSCC>
);

ready(() => {
  const rootElement =
    document.getElementById(rootElementId) || document.getElementById(rootElementLegacyId);
  if (rootElement) {
    renderWithErrorBoundary(withTranslations(<App />), rootElement);
  }

  const mountGroupTransactions = createGroupTransactionsMount(withTranslations);
  const mountGroupRevenueSummary = createGroupRevenueSummaryMount(withTranslations);

  const isGroupConfigurePage = () => {
    const pathname = window.location.pathname.toLowerCase();
    return [groupConfigurePathname, groupConfigureLegacyPathname].some(
      configurePathname => pathname.includes(configurePathname)
    );
  };

  if (isGroupConfigurePage()) {
    mountGroupTransactions();
    mountGroupRevenueSummary();
  }
});
