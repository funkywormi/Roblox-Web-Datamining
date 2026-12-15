import React, { FunctionComponent, useEffect, useState } from 'react';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import { getRevenueSummary } from '../services/transactionsDataService';
import SummaryTable from '../components/SummaryTable';
import { TransactionType } from '../ts';
import type {
  ApiError,
  RevenueSummaryTotals,
  SystemFeedbackService,
  UsedTransactionTypes
} from '../ts';

interface SummaryContainerProps {
  translate: TranslateFunction;
  systemFeedbackService: Pick<SystemFeedbackService, 'warning'>;
  userId: number | undefined;
  transactionTypeOptions: UsedTransactionTypes;
  usedTypes: number;
  timeFrame: string;
  onTransactionTypeSelect: (transactionType: TransactionType) => void;
}

const SummaryContainer: FunctionComponent<SummaryContainerProps> = ({
  translate,
  systemFeedbackService,
  userId,
  transactionTypeOptions,
  usedTypes,
  timeFrame,
  onTransactionTypeSelect
}) => {
  // States
  const [summaryData, setSummaryData] = useState<Partial<RevenueSummaryTotals>>({});

  // Retrieve total amounts by category
  useEffect(() => {
    if (usedTypes === 0) {
      return;
    }

    //  Call endpoint for totals given a timeframe only if not stored
    getRevenueSummary(userId, usedTypes, timeFrame).then(
      response => {
        setSummaryData(response);
      },
      (errors: ApiError[]) => {
        if (errors.length >= 0 && errors[0]!.code) {
          const errorCode = errors[0]!.code;
          systemFeedbackService.warning(`Error Code: ${errorCode}`);
        }
      }
    );
  }, [userId, usedTypes, timeFrame, systemFeedbackService]);

  return (
    <div className='summary'>
      <SummaryTable
        translate={translate}
        data={summaryData}
        transactionTypes={transactionTypeOptions}
        onTransactionTypeSelect={onTransactionTypeSelect}
      />
    </div>
  );
};

export default SummaryContainer;
