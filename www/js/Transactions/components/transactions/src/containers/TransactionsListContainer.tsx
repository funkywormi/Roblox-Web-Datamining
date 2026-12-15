import classNames from 'classnames';
import { CursorPager } from '@rbx/core-scripts/util/cursor-pagination';
import React, { FunctionComponent, useEffect, useState, useRef, useCallback } from 'react';
import { Pagination, Loading } from '@rbx/core-ui/legacy/react-style-guide';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import { getTransactionHistory } from '../services/transactionsDataService';
import {
  getSubscriptionProductKey,
  fetchSubscriptionProductInfo
} from '../services/subscriptionsDataService';
import TransactionsTable from '../components/TransactionsTable';
import { AgentType, LOAD_PAGE_SIZE, TransactionType } from '../ts';
import type { ApiError, Transaction, TransactionHistoryParams } from '../ts';

type TransactionsPager = CursorPager<Transaction, TransactionHistoryParams>;

interface TransactionsListContainerProps {
  translate: TranslateFunction;
  targetId: number | string | undefined;
  targetType: AgentType | string;
  transactionType: TransactionType | string;
  itemPricingType?: string;
  pageSize: number;
  setHasTransactions?: (hasTransactions: boolean) => void;
  className?: string;
  isLegalTextDisplayed?: boolean;
  isFiatPaidAccessEnabled?: boolean;
}

const ignoreHasTransactions = (): void => undefined;

const TransactionsContainer: FunctionComponent<TransactionsListContainerProps> = ({
  translate,
  targetId,
  targetType,
  transactionType,
  itemPricingType,
  pageSize,
  setHasTransactions = ignoreHasTransactions,
  className = '',
  isLegalTextDisplayed = false,
  isFiatPaidAccessEnabled = false
}) => {
  // State hooks
  const [transactionPage, setTransactionPage] = useState<Transaction[] | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | false>(false);

  /**
   * Use subscriptions-api to fetch the name and image asset id for each
   * subscription product in the set of transactionItems.
   */
  const loadSubscriptionProducts = useCallback(async (transactionItems: Transaction[]) => {
    const uniqueSubscriptionsMap = await fetchSubscriptionProductInfo(transactionItems);
    transactionItems.forEach(txn => {
      const detailsMap = txn.details;
      const subscriptionProductKey = getSubscriptionProductKey(
        txn.details.subscriptionProductTargetId,
        txn.details.subscriptionProductTargetType
      );
      const subscriptionProduct = uniqueSubscriptionsMap[subscriptionProductKey]!;
      detailsMap.iconImageAssetId =
        subscriptionProduct.subscriptionProductInfo.iconImageAssetId;
      detailsMap.name = subscriptionProduct.subscriptionProductInfo.name;
    });
  }, []);

  // Pagination
  const pagerRef = useRef<TransactionsPager | null>(null);

  const loadPage = useCallback(
    async (pageLoaderCallback: () => Promise<void>) => {
      try {
        await pageLoaderCallback();
      } catch (error) {
        setTransactionPage([]);
        setLoading(false);
        const failure = error as { data?: ApiError[] } | undefined;
        if ((failure?.data?.length ?? 0) > 0 && failure!.data![0]!.userFacingMessage) {
          setErrorMessage(failure!.data![0]!.userFacingMessage!);
        } else {
          setErrorMessage(translate('Message.UnknownError'));
        }
      }
    },
    [translate]
  );

  const handlePagination = (pageNumber: number) => {
    loadPage(async () => {
      setLoading(true);
      const pager = pagerRef.current!;
      let transactionItems: Transaction[] = [];
      if (pageNumber < pager.currentPageNumber) {
        transactionItems = await pager.loadPreviousPage();
      } else if (pageNumber > pager.currentPageNumber) {
        transactionItems = await pager.loadNextPage();
      }
      if (
        transactionType === TransactionType.SubscriptionsRevsharePayout ||
        transactionType === TransactionType.GroupSubscriptionsRevsharePayout
      ) {
        await loadSubscriptionProducts(transactionItems);
      }
      setTransactionPage(transactionItems);
      setLoading(false);
    });
  };

  useEffect(() => {
    pagerRef.current = new CursorPager(pageSize, LOAD_PAGE_SIZE, getTransactionHistory);
    let shouldUpdate = true;
    const loadFirstPage = () => {
      loadPage(async () => {
        setLoading(true);
        const pager = pagerRef.current!;
        const transactionItems = await pager.setPagingParametersAndLoadFirstPage({
          targetId,
          targetType,
          transactionType,
          itemPricingType,
          isFiatPaidAccessEnabled
        } as TransactionHistoryParams);
        if (
          transactionType === TransactionType.SubscriptionsRevsharePayout ||
          transactionType === TransactionType.GroupSubscriptionsRevsharePayout
        ) {
          await loadSubscriptionProducts(transactionItems);
        }
        if (shouldUpdate) {
          setTransactionPage(transactionItems);
          setHasTransactions((transactionItems?.length ?? 0) > 0);
          setLoading(false);
        }
      });
    };

    loadFirstPage();

    // Disregard results of in progress updates if we switch to a new transaction type or page size
    return () => {
      shouldUpdate = false;
    };
  }, [
    transactionType,
    itemPricingType,
    pageSize,
    loadPage,
    targetId,
    targetType,
    setHasTransactions,
    loadSubscriptionProducts
  ]);

  if (transactionPage == null) return <Loading />;

  return (
    <div className={className}>
      {transactionPage.length === 0 && !isLoading ? (
        <div className='section-content-off'>
          {errorMessage || translate('Message.NoTransactions')}
        </div>
      ) : (
        <div className={classNames('transactions-container', { faded: isLoading })}>
          <TransactionsTable
            translate={translate}
            targetType={targetType}
            transactions={transactionPage}
          />
          <Pagination
            current={pagerRef.current!.currentPageNumber}
            hasNext={pagerRef.current!.hasNextPage}
            onChange={handlePagination}
          />
          {isLegalTextDisplayed &&
            (transactionType === TransactionType.PremiumStipend ||
              transactionType === TransactionType.CurrencyPurchase) && (
              <span className='text-footer legal-text-holder'>
                {translate('Description.LegalText')}
              </span>
            )}
        </div>
      )}
    </div>
  );
};

export default TransactionsContainer;
