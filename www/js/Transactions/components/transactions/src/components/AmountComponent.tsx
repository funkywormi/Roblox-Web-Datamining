import React, { FunctionComponent } from 'react';
import Intl from '@rbx/core-scripts/intl';
import {
  EMPTY_AMOUNT_PLACEHOLDER,
  TransactionOriginType,
  TransactionSubType
} from '../ts';

export interface AmountComponentTransaction {
  transactionType?: TransactionOriginType | string;
  transactionSubtype?: TransactionSubType | string;
  details?: { status?: string } | null;
}

interface AmountComponentProps {
  amount?: number;
  amountInLocalCurrency?: string;
  transaction?: AmountComponentTransaction;
}

const defaultTransaction: AmountComponentTransaction = {
  transactionType: '',
  details: {
    status: 'Invalid'
  }
};

const AmountComponent: FunctionComponent<AmountComponentProps> = ({
  amount = 0,
  amountInLocalCurrency = '',
  transaction = defaultTransaction
}) => {
  const intl = new Intl();

  if (amountInLocalCurrency) {
    return <span className='amount-display'>{amountInLocalCurrency}</span>;
  }

  // A gift receipt records an item received, not Robux moved, so its amount is always 0. Showing
  // "R$ 0" reads as a free purchase; a dash says the column does not apply to this row.
  if (transaction?.transactionSubtype === TransactionSubType.GiftReceipt) {
    return <span className='amount-display'>{EMPTY_AMOUNT_PLACEHOLDER}</span>;
  }

  return (
    <span className='amount-display'>
      <span>{amount < 0 ? '-' : ''}</span>
      <span className='icon-robux-16x16' />
      <span
        className={
          transaction?.details?.status === 'Rejected' &&
          transaction?.transactionType === TransactionOriginType.CashOut
            ? 'rejected-amount'
            : ''
        }>
        {intl.n(Math.abs(amount))}
      </span>
    </span>
  );
};

export default AmountComponent;
