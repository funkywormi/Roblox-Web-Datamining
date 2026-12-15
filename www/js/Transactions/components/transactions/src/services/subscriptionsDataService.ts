import * as httpService from '@rbx/core-scripts/http';
import environmentUrls from '@rbx/environment-urls';
import type { SubscriptionProductInfoResponse, Transaction } from '../ts';

const getSubscriptionProductKey = (
  targetId: number | string | undefined,
  targetType: string | undefined
): string => {
  let typePrefix = 'unknown';
  switch (targetType) {
    case 'DeveloperSubscriptionProduct':
      typePrefix = 'EXP';
      break;
    default:
      break;
  }
  return `${typePrefix}-${targetId}`;
};

function getSubscriptionsUrl(targetKey: string): string {
  // includeDeletedProduct is true since the developer should see transactions for deleted products
  return `${environmentUrls.apiGatewayUrl}/v1/subscriptions/${targetKey}/product-info?includeDeletedProduct=true`;
}

const getSubscriptionProductInfoRequest = (targetKey: string) => {
  const urlConfig = {
    url: getSubscriptionsUrl(targetKey),
    retryable: true,
    withCredentials: true
  };

  return httpService.get<SubscriptionProductInfoResponse>(urlConfig);
};

const fetchSubscriptionProductInfo = async (
  transactionItems: Transaction[]
): Promise<Record<string, SubscriptionProductInfoResponse>> => {
  const uniqueSubscriptionProductIds = [
    ...new Set(
      transactionItems.map(txn =>
        getSubscriptionProductKey(
          txn.details.subscriptionProductTargetId,
          txn.details.subscriptionProductTargetType
        )
      )
    )
  ];
  const uniqueSubscriptionsMap: Record<string, SubscriptionProductInfoResponse> = {};
  const requests = uniqueSubscriptionProductIds.map(async subscriptionProductId => {
    const { data } = await getSubscriptionProductInfoRequest(subscriptionProductId);
    uniqueSubscriptionsMap[subscriptionProductId] = data;
  });
  await Promise.all(requests);
  return uniqueSubscriptionsMap;
};

export { getSubscriptionProductKey, fetchSubscriptionProductInfo };
