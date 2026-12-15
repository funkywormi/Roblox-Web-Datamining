import { sendEventWithTarget, targetTypes } from '@rbx/core-scripts/event-stream';
import paymentFlowAnalyticsService from '@rbx/core-scripts/payments-flow';
import transactionsEventContext from '../constants/contextConstants';

export function sendTransactionTypeClickEvent(selectValue: string): void {
  sendEventWithTarget(
    'TransactionTypeSelection',
    transactionsEventContext,
    { type: selectValue },
    targetTypes.WWW
  );
}

export function sendTimeFrameClickEvent(selectValue: string): void {
  sendEventWithTarget(
    'TimeFrameSelection',
    transactionsEventContext,
    { type: selectValue },
    targetTypes.WWW
  );
}

export function sendRobuxPageClickEvent(): void {
  sendEventWithTarget(
    'RobuxPageClick',
    transactionsEventContext,
    { pg: 'Robux' },
    targetTypes.WWW
  );
  paymentFlowAnalyticsService.sendUserPurchaseFlowEvent(
    paymentFlowAnalyticsService.ENUM_TRIGGERING_CONTEXT.WEB_ROBUX_PURCHASE,
    false,
    paymentFlowAnalyticsService.ENUM_VIEW_NAME.TRANSACTION_PAGE,
    paymentFlowAnalyticsService.ENUM_PURCHASE_EVENT_TYPE.USER_INPUT,
    paymentFlowAnalyticsService.ENUM_VIEW_MESSAGE.BUY_ROBUX
  );
}
