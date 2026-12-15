import React, { ReactElement } from 'react';
import { groupTransactionsContainerId } from './app.config';
import GroupTransactionsApp from './GroupTransactionsApp';
import createObservedMount from './observedMount';

const createGroupTransactionsMount = (
  wrap: (app: ReactElement) => ReactElement = app => app
): (() => void) =>
  createObservedMount(groupTransactionsContainerId, ({ targetid, transactiontype }) =>
    targetid && transactiontype
      ? wrap(<GroupTransactionsApp targetId={targetid} transactionType={transactiontype} />)
      : null
  );

export default createGroupTransactionsMount;
