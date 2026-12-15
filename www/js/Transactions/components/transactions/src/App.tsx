import React, { FunctionComponent } from 'react';
import { useTransactionsTranslate } from './hooks/useTransactionsTranslate';
import { EconomyMetadataProvider } from './hooks/useEconomyMetadata';
import TransactionsLoader from './containers/TransactionsLoader';

const App: FunctionComponent = () => {
  const translate = useTransactionsTranslate();
  return (
    <EconomyMetadataProvider>
      <TransactionsLoader translate={translate} />
    </EconomyMetadataProvider>
  );
};

export default App;
