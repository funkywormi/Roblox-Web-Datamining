import React, { FunctionComponent } from 'react';
import { useGroupRevenueSummaryTranslate } from './hooks/useTransactionsTranslate';
import GroupRevenueSummary from './components/GroupRevenueSummary';

type GroupRevenueSummaryAppProps = {
  targetId: string;
};

const GroupRevenueSummaryApp: FunctionComponent<GroupRevenueSummaryAppProps> = ({ targetId }) => {
  const translate = useGroupRevenueSummaryTranslate();
  return <GroupRevenueSummary translate={translate} targetId={targetId} />;
};

export default GroupRevenueSummaryApp;
