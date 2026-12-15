import classNames from 'classnames';
import React, { FunctionComponent } from 'react';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import AmountComponent from './AmountComponent';

interface SummaryTableRowComponentProps {
  transactionTypeLabel: string;
  amount?: number;
  onViewDetails?: (() => void) | null;
  translate: TranslateFunction;
}

const SummaryTableRowComponent: FunctionComponent<SummaryTableRowComponentProps> = ({
  transactionTypeLabel,
  amount = 0,
  onViewDetails = null,
  translate
}) => {
  const pendingRobuxString = translate('Label.TransactionTypePendingRobux');
  const totalString = translate('Heading.Total');

  return (
    <tr>
      {transactionTypeLabel !== pendingRobuxString && (
        <td
          className={classNames('summary-transaction-label', {
            'font-bold': transactionTypeLabel === totalString
          })}>
          {transactionTypeLabel}
          {onViewDetails && (
            <button type='button' className='btn-link summary-view-details' onClick={onViewDetails}>
              {translate('Action.ViewDetails')}
            </button>
          )}
        </td>
      )}
      {transactionTypeLabel === pendingRobuxString && (
        <td className='summary-transaction-pending-text text-disabled'>{transactionTypeLabel}</td>
      )}
      <td
        className={classNames('amount', 'icon-robux-container', {
          'text-disabled': transactionTypeLabel === pendingRobuxString,
          'font-bold': transactionTypeLabel === totalString
        })}>
        <AmountComponent amount={amount} />
      </td>
    </tr>
  );
};

export default SummaryTableRowComponent;
