import classNames from 'classnames';
import React, { FunctionComponent } from 'react';
import { authenticatedUser } from '../utils/currentUser';
import { Tooltip } from '@rbx/core-ui/legacy/react-style-guide';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import { Icon } from '@rbx/foundation-ui';
import AmountComponent from './AmountComponent';
import TransactionReportMenu from './TransactionReportMenu';
import DateComponent from './DateComponent';
import SourceCell from './SourceCell';
import DescriptionCell from './DescriptionCell';
import O18BoostBadge from './O18BoostBadge';
import {
  getCurrencyTransferRequestId,
  shouldShowCurrencyTransferReport
} from '../utils/currencyTransferDescription';
import { getO18BadgeProps } from '../utils/o18BadgeProps';
import { getBuyRobuxUrl } from '../utils/urlHelper';
import getEffectiveTransactionOriginType from '../utils/getEffectiveTransactionOriginType';
import { TransactionOriginType } from '../ts';
import type { Transaction } from '../ts';
import FIRST_DAILY_ENGAGEMENT_PAYOUT_DATE from '../constants/dailyEngagementConstants';

interface TransactionsTableRowProps {
  translate: TranslateFunction;
  transaction: Transaction;
  showReportColumn?: boolean;
}

const TransactionsTableRow: FunctionComponent<TransactionsTableRowProps> = ({
  translate,
  transaction,
  showReportColumn = false
}) => {
  let TooltipContent = '';
  let amount = transaction.currency?.amount || 0;

  const effectiveType = getEffectiveTransactionOriginType(transaction);

  switch (effectiveType) {
    case TransactionOriginType.Sale:
    case TransactionOriginType.AffiliateSale:
    case TransactionOriginType.GroupPayout:
    case TransactionOriginType.PrivateServerEngagementPayout:
      TooltipContent = translate('Description.PendingRobuxSaleHold');
      break;
    case TransactionOriginType.EngagementPayout:
    case TransactionOriginType.GroupEngagementPayout:
      if (
        transaction.created &&
        new Date(transaction.created) < new Date(FIRST_DAILY_ENGAGEMENT_PAYOUT_DATE)
      ) {
        TooltipContent = translate('Description.PendingRobuxEngagementHold');
      } else {
        TooltipContent = translate('Description.PendingRobuxDailyEngagementHold');
      }
      break;
    case TransactionOriginType.AdsRevsharePayout:
    case TransactionOriginType.GroupAdsRevsharePayout:
      TooltipContent = translate('Description.PendingRobuxAdsRevsharePayout');
      break;
    case TransactionOriginType.AffiliatePayout:
      TooltipContent = translate('Description.PendingAudienceExpansionHold');
      break;
    case TransactionOriginType.SubscriptionsRevsharePayout:
    case TransactionOriginType.GroupSubscriptionsRevsharePayout:
      TooltipContent = translate('Description.PendingRobuxSubscriptionsPayout');
      break;
    case TransactionOriginType.LicensingPayment:
      TooltipContent = translate('Description.PendingRobuxLicensingPayment');
      break;
    case TransactionOriginType.SubscriptionReferralPayout:
      TooltipContent = translate('Description.PendingRobuxReferralPayout');
      break;
    case TransactionOriginType.CurrencyTransfer:
      // Pending currency transfers use an inline sandglass + text instead of the clock tooltip.
      break;
    case TransactionOriginType.SubscriptionsRevshareClawback:
    case TransactionOriginType.GroupSubscriptionsRevshareClawback:
    case TransactionOriginType.LicensingPaymentClawback:
      // Subscription and license clawbacks (reversals) should be negative since
      // they are rendered with payouts in the same table view.
      amount = -amount;
      break;
    default:
      break;
  }

  const showCurrencyTransferReport =
    showReportColumn && shouldShowCurrencyTransferReport(transaction, authenticatedUser?.id);
  const currencyTransferReportTargetIdStr = showCurrencyTransferReport
    ? getCurrencyTransferRequestId(transaction) ?? ''
    : '';

  const o18BadgeProps = getO18BadgeProps(transaction, translate);

  return (
    <tr className={classNames({ pending: transaction.isPending })}>
      <td className='date'>
        <DateComponent date={new Date(transaction.created)} />
      </td>
      <td className='user'>
        <SourceCell transaction={transaction} translate={translate} />
      </td>
      <td className='item'>
        <DescriptionCell transaction={transaction} translate={translate} />
      </td>
      <td className='amount icon-robux-container'>
        <AmountComponent
          amount={amount}
          amountInLocalCurrency={transaction.amountInLocalCurrency}
          transaction={transaction}
        />
        {/* CurrencyTransfer pending uses a dedicated icon and tooltip because the pending state
            requires user action (accepting on the Buy Robux page), unlike other pending types
            which are system-held and resolve automatically. */}
        {transaction.transactionType === TransactionOriginType.CurrencyTransfer &&
        transaction.isPending ? (
          <Tooltip
            id='pending-robux-tooltip'
            placement='top'
            content={
              translate('Tooltip.CurrencyTransfer') ||
              'Go to the Buy Robux page to accept these Robux.'
            }>
            <a
              href={getBuyRobuxUrl()}
              className='currency-transfer-pending-link'>
              <Icon name='icon-regular-clock-dashed' className='currency-transfer-pending-icon' />
            </a>
          </Tooltip>
        ) : (
          TooltipContent &&
          transaction.isPending && (
            <Tooltip id='pending-robux-tooltip' placement='top' content={TooltipContent}>
              <span className='icon-clock' />
            </Tooltip>
          )
        )}
        {o18BadgeProps && <O18BoostBadge {...o18BadgeProps} />}
      </td>
      {showReportColumn ? (
        <td className='row-actions'>
          {showCurrencyTransferReport ? (
            <TransactionReportMenu
              translate={translate}
              abuseVector='transaction_transfer'
              reportTargetIdStr={currencyTransferReportTargetIdStr}
            />
          ) : null}
        </td>
      ) : null}
    </tr>
  );
};

export default TransactionsTableRow;
