import React, { FunctionComponent } from 'react';
import { TranslationConfig, withTranslations, WithTranslationsProps } from 'react-utilities';
import { groupRevenueSummaryTranslation } from './app.config';
import GroupRevenueSummary from './components/GroupRevenueSummary';

type GroupRevenueSummaryAppProps = {
  targetId: string;
};

const GroupRevenueSummaryApp: FunctionComponent<
  GroupRevenueSummaryAppProps & WithTranslationsProps
> = ({ translate, targetId }) => {
  return <GroupRevenueSummary translate={translate} targetId={targetId} />;
};

export default withTranslations<GroupRevenueSummaryAppProps>(
  GroupRevenueSummaryApp,
  groupRevenueSummaryTranslation as TranslationConfig
);
