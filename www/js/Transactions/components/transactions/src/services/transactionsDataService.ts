import * as httpService from '@rbx/core-scripts/http';
import {
  getTransactionsUrl,
  getRevenueSummaryUrl,
  getUsedTransactionTypesUrl,
  getCurrencyUrl,
  getEconomyMetadataUrl,
  getTwoStepVerificationUrl,
  getSalesReportDownloadUrl,
  getFiatPaidAccessPurchasesUrl,
  getCheckHasFiatPaidAccessPurchaseUrl
} from '../utils/urlHelper';
import errorCodes from '../constants/errorConstants';
import {
  AgentType,
  SummaryTimeFrame,
  TransactionItemType,
  TransactionOriginType
} from '../ts';
import type {
  ApiError,
  ApiResponse,
  CurrencyResponse,
  EconomyMetadata,
  FiatPaidAccessPurchasesResponse,
  HasFiatPaidAccessPurchaseResponse,
  HttpFailure,
  RevenueSummaryTotals,
  SalesReportDownloadRequest,
  Transaction,
  TransactionHistoryPage,
  TransactionHistoryParams,
  TransactionsPageResponse,
  TwoStepVerificationConfiguration,
  UsedTransactionTypeFlags
} from '../ts';
import { PRICING_TYPE_FIAT_PAID_ACCESS } from '../constants/itemPricingTypeConstants';

const cachedRevenueSummaryResponses: Record<string, RevenueSummaryTotals | null> = {
  [SummaryTimeFrame.Day]: null,
  [SummaryTimeFrame.Week]: null,
  [SummaryTimeFrame.Month]: null,
  [SummaryTimeFrame.Year]: null
};
const FIAT_PURCHASE_STATUS_REFUNDED = 'PURCHASE_STATUS_REFUNDED';
const ENTITY_TYPE_USER = 'ENTITY_TYPE_USER';

function inverseDateCompare(transaction1: Transaction, transaction2: Transaction): number {
  const d1 = new Date(transaction1.created);
  const d2 = new Date(transaction2.created);

  if (d1.valueOf() > d2.valueOf()) {
    return -1;
  }
  if (d1.valueOf() < d2.valueOf()) {
    return 1;
  }
  return 0;
}

const getTransactionHistoryRequest = (params: TransactionHistoryParams) => {
  const urlConfig = {
    url: getTransactionsUrl(params.targetId, params.targetType),
    retryable: true,
    withCredentials: true
  };
  const data = {
    cursor: params.cursor,
    limit: params.count,
    transactionType: params.transactionType,
    itemPricingType: params.itemPricingType
  };

  return httpService.get<TransactionsPageResponse>(urlConfig, data);
};

// Make a call to economyAPI endpoint to retrieve transactions
const getTransactionHistory = async (
  params: TransactionHistoryParams
): Promise<TransactionHistoryPage> => {
  return new Promise((resolve, reject) => {
    if (params.transactionType) {
      if (
        params.isFiatPaidAccessEnabled &&
        params.itemPricingType === PRICING_TYPE_FIAT_PAID_ACCESS
      ) {
        const url = getFiatPaidAccessPurchasesUrl(params.count, params.cursor, false);
        httpService.get<FiatPaidAccessPurchasesResponse>(url).then(
          response => {
            const { data } = response;
            const { purchases, previousCursor, nextCursor, hasMore } = data;
            const mapData = {
              nextPageCursor: hasMore ? nextCursor : null,
              previousPageCursor: previousCursor,
              items: purchases.map(purchase => ({
                id: purchase.transactionId,
                created: purchase.createdTime,
                agent: {
                  id: purchase.seller.longValue,
                  type:
                    purchase.seller.type === ENTITY_TYPE_USER ? AgentType.User : AgentType.Group,
                  name: purchase.sellerName
                },
                details: {
                  id: purchase.rootPlaceId,
                  name: purchase.universeName,
                  type: TransactionItemType.Place,
                  place: {
                    placeId: purchase.rootPlaceId,
                    name: purchase.universeName,
                    universeId: purchase.universeId
                  },
                  refunded: purchase.status === FIAT_PURCHASE_STATUS_REFUNDED,
                  agreementId: purchase.agreementId,
                  licensingPaymentTransactionOriginType:
                    purchase.licensingPaymentTransactionOriginType
                },
                amountInLocalCurrency: purchase.priceSold.localizedFormattedFiatPrice,
                transactionType: TransactionOriginType.Purchase
              })) as Transaction[],
              fetchBackwardsFromCursor: false
            };
            resolve(mapData);
          },
          (error: HttpFailure | undefined) => {
            if (error?.data?.errors) {
              // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
              reject(error.data.errors);
            }
          }
        );
      } else {
        getTransactionHistoryRequest(params).then(
          response => {
            const { data } = response;
            const { data: rawItems, previousPageCursor, nextPageCursor } = data;
            const items = rawItems.sort(inverseDateCompare);

            let formattedItems: Transaction[] | undefined;
            if (params.targetType === AgentType.Group) {
              formattedItems = items.map(transaction => {
                return {
                  ...transaction,
                  transactionType: params.transactionType as TransactionOriginType
                };
              });
            }

            const mapData = {
              nextPageCursor,
              previousPageCursor,
              items: formattedItems || items
            };
            resolve(mapData);
          },
          (error: HttpFailure | undefined) => {
            if (error?.data?.errors) {
              // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
              reject(error.data.errors);
            }
          }
        );
      }
    } else {
      const errors: ApiError[] = [{ code: errorCodes.invalidUser }];
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
      reject(errors);
    }
  });
};

// Make a call to economyAPI endpoint to retrieve summary data (totals)
function getRevenueSummary(
  userId: number | undefined,
  usedTypes: number,
  timeFrame: string
): Promise<RevenueSummaryTotals> {
  const url = getRevenueSummaryUrl(userId, usedTypes, timeFrame);
  return new Promise((resolve, reject) => {
    const cachedResponse = cachedRevenueSummaryResponses[timeFrame];
    if (cachedResponse) {
      resolve(cachedResponse);
      return;
    }
    if (timeFrame) {
      httpService.get<RevenueSummaryTotals>(url).then(
        response => {
          // Cache result
          cachedRevenueSummaryResponses[timeFrame] = response.data;
          resolve(response.data);
        },
        (errors: HttpFailure | undefined) => {
          if (errors && errors.response && errors.response.data && errors.response.data.errors) {
            // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
            reject(errors.response.data.errors);
          }
        }
      );
    } else {
      const errors: ApiError[] = [{ code: errorCodes.invalidUserId }];
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
      reject(errors);
    }
  });
}

// Make a call to economyAPI endpoint to retrieve transaction types user has
// used in their lifetime
function getUsedTransactionTypeFlags(
  userId: number | undefined
): Promise<UsedTransactionTypeFlags> {
  const url = getUsedTransactionTypesUrl(userId);
  return new Promise((resolve, reject) => {
    httpService.get<UsedTransactionTypeFlags>(url).then(
      response => {
        resolve(response.data);
      },
      (errors: HttpFailure | undefined) => {
        if (errors && errors.response && errors.response.data && errors.response.data.errors) {
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
          reject(errors.response.data.errors);
        }
      }
    );
  });
}

function getHasFiatPaidAccessPurchase(): Promise<boolean> {
  const url = getCheckHasFiatPaidAccessPurchaseUrl();
  return new Promise((resolve, reject) => {
    httpService.get<HasFiatPaidAccessPurchaseResponse>(url).then(
      response => {
        resolve(response.data.hasPurchases);
      },
      (errors: HttpFailure | undefined) => {
        if (errors && errors.response && errors.response.data && errors.response.data.errors) {
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
          reject(errors.response.data.errors);
        }
      }
    );
  });
}

// Make a call to economyAPI endpoint to retrieve currency balance
function getCurrency(userId: number | undefined): Promise<CurrencyResponse> {
  const url = getCurrencyUrl(userId);
  return new Promise((resolve, reject) => {
    if (userId) {
      httpService.get<CurrencyResponse>(url).then(
        response => {
          resolve(response.data);
        },
        (errors: HttpFailure | undefined) => {
          if (errors && errors.response && errors.response.data && errors.response.data.errors) {
            // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
            reject(errors.response.data.errors);
          }
        }
      );
    } else {
      const errors: ApiError[] = [{ code: errorCodes.invalidUserId }];
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
      reject(errors);
    }
  });
}

function getUserConfiguration(
  userId: number | undefined
): Promise<TwoStepVerificationConfiguration> {
  const url = getTwoStepVerificationUrl(userId);
  return new Promise((resolve, reject) => {
    httpService.get<TwoStepVerificationConfiguration>(url).then(
      response => {
        resolve(response.data);
      },
      (errors: HttpFailure | undefined) => {
        if (errors?.data?.errors) {
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
          reject(errors.data.errors);
        }
      }
    );
  });
}

function getEconomyMetadata(): Promise<EconomyMetadata> {
  const url = getEconomyMetadataUrl();
  return new Promise(resolve => {
    httpService.get<EconomyMetadata>(url).then(
      (response: ApiResponse<EconomyMetadata> | undefined) => {
        if (response?.data) {
          resolve(response.data);
        }
        resolve({});
      },
      _ => {
        resolve({});
      }
    );
  });
}

function requestSalesReportDownload(
  targetId: number | string | undefined,
  targetType: AgentType | string,
  dateRange: Date[],
  transactionType: string
): Promise<unknown> {
  const url = getSalesReportDownloadUrl();
  const [start, end] = dateRange as [Date, Date];
  const requestBody: SalesReportDownloadRequest = {
    targetId,
    targetType,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    transactionType
  };
  return new Promise((resolve, reject) => {
    httpService.post(url, requestBody).then(
      response => {
        resolve(response.data);
      },
      (errors: HttpFailure | undefined) => {
        if (errors?.data?.errors) {
          // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
          reject(errors.data.errors);
        }
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
        reject(errors);
      }
    );
  });
}

export {
  getTransactionHistory,
  getRevenueSummary,
  getUsedTransactionTypeFlags,
  getCurrency,
  getUserConfiguration,
  getEconomyMetadata,
  requestSalesReportDownload,
  getHasFiatPaidAccessPurchase
};
