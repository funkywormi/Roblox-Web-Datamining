import React, { FunctionComponent } from 'react';
import { useTransactionsTranslate } from './hooks/useTransactionsTranslate';
import { EconomyMetadataProvider } from './hooks/useEconomyMetadata';
import GroupTransactionsContainer from './containers/GroupTransactionsContainer';

interface GroupTransactionsAppProps {
  targetId: string;
  transactionType: string;
}

const GroupTransactionsApp: FunctionComponent<GroupTransactionsAppProps> = ({
  targetId,
  transactionType
}) => {
  const translate = useTransactionsTranslate();
  return (
    <EconomyMetadataProvider>
      <GroupTransactionsContainer
        translate={translate}
        targetId={targetId}
        transactionType={transactionType}
      />
    </EconomyMetadataProvider>
  );
};

export default GroupTransactionsApp;
