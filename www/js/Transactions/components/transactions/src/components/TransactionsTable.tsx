import classNames from 'classnames';
import React, { FunctionComponent, useMemo } from 'react';
import { authenticatedUser } from '../utils/currentUser';
import { Tooltip } from '@rbx/core-ui/legacy/react-style-guide';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import type { TooltipWithOptionalId } from './legacyStyleGuideTypes';
import TransactionsTableRow from './TransactionsTableRow';
import { shouldShowCurrencyTransferReport } from '../utils/currencyTransferDescription';
import { AgentType } from '../ts';
import type { Transaction } from '../ts';
import { useEconomyMetadata } from '../hooks/useEconomyMetadata';

interface TransactionsTableProps {
  translate: TranslateFunction;
  targetType: AgentType | string;
  transactions: Transaction[];
}

const TransactionsTable: FunctionComponent<TransactionsTableProps> = ({
  translate,
  targetType,
  transactions
}) => {
  const AmountTooltip = Tooltip as TooltipWithOptionalId;
  const { metadata } = useEconomyMetadata();
  const amountTooltipText =
    translate('Tooltip.GroupSalesAmount') ||
    'Amount is net payout amount excluding commission, marketplace fee, and recurring group payouts.';

  const showReportColumn = useMemo(
    () => transactions.some(t => shouldShowCurrencyTransferReport(t, authenticatedUser?.id)),
    [transactions]
  );

  return (
    <table
      className={classNames('table', 'table-striped', 'transactions', {
        'transactions--has-row-actions': showReportColumn
      })}>
      <colgroup>
        <col />
        <col />
        <col />
        <col />
        {showReportColumn ? <col className='transactions-col-row-actions' /> : null}
      </colgroup>
      <tbody>
        <tr>
          <th className='date'>{translate('Heading.Date')}</th>
          <th className='user'>{translate('Heading.Source')}</th>
          <th className='item'>{translate('Heading.Description')}</th>
          <th className='amount'>
            {targetType === AgentType.Group
              ? translate('Heading.GroupAmount')
              : translate('Heading.Amount')}
            {metadata?.isGroupSalesAmountTooltipEnabled && targetType === AgentType.Group && (
              <AmountTooltip content={amountTooltipText} placement='bottom'>
                <span className='icon-moreinfo-16x16' />
              </AmountTooltip>
            )}
          </th>
          {showReportColumn ? (
            <th
              className='row-actions'
              scope='col'
              aria-label={translate('Label.ReportItemMenu') || 'Row actions'}
            />
          ) : null}
        </tr>
        {transactions.map(transaction => {
          return (
            <TransactionsTableRow
              key={transaction.idHash ?? transaction.id}
              translate={translate}
              transaction={transaction}
              showReportColumn={showReportColumn}
            />
          );
        })}
      </tbody>
    </table>
  );
};

export default TransactionsTable;
