import environmentUrls from '@rbx/environment-urls';
import type { UrlConfig } from '@rbx/core-scripts/http';
import { AgentType } from '../ts';

function getTransactionsUrl(targetId: number | string, targetType: AgentType | string): string {
  const targetTypePathName = targetType === AgentType.User ? 'users' : 'groups';
  return `${environmentUrls.apiGatewayUrl}/transaction-records/v1/${targetTypePathName}/${targetId}/transactions`;
}

function getRevenueSummaryUrl(
  userId: number | undefined,
  usedTypes: number,
  timeFrame: string
): UrlConfig {
  const urlPath = `${environmentUrls.apiGatewayUrl}/transaction-records/v1/users/${userId}/transaction-totals?usedTypes=${usedTypes}&timeFrame=${timeFrame}&transactionType=summary`;
  return { url: urlPath, withCredentials: true };
}

function getUsedTransactionTypesUrl(userId: number | undefined): UrlConfig {
  const urlPath = `${environmentUrls.apiGatewayUrl}/transaction-records/v1/users/${userId}/transaction-types`;
  return { url: urlPath, withCredentials: true };
}

function getBuyRobuxUrl(): string {
  return `${environmentUrls.websiteUrl}/upgrades/robux`;
}

function getParentalControlsUrl(): string {
  return '/my/account#!/parental-controls';
}

function getCurrencyUrl(userId: number | undefined): UrlConfig {
  const urlPath = `${environmentUrls.economyApi}/v1/users/${userId}/currency`;
  return { url: urlPath, withCredentials: true };
}

function getEconomyMetadataUrl(): UrlConfig {
  const urlPath = `${environmentUrls.economyApi}/v2/metadata`;
  return { url: urlPath, withCredentials: true };
}

function getTwoStepVerificationUrl(userId: number | undefined): UrlConfig {
  const urlPath = `${environmentUrls.twoStepVerificationApi}/v1/users/${userId}/configuration`;
  return { url: urlPath, withCredentials: true };
}

function getSalesReportDownloadUrl(): UrlConfig {
  const urlPath = `${environmentUrls.apiGatewayUrl}/transaction-records/v1/sales/sales-report-download`;
  return { url: urlPath, withCredentials: true };
}

function getParentInfoUrl(): UrlConfig {
  const urlPath = `${environmentUrls.apiGatewayUrl}/parental-controls-api/v1/parental-controls/get-linked-parents`;
  return { url: urlPath, withCredentials: true };
}

function getFiatPaidAccessPurchasesUrl(
  limit: number,
  cursor: string | null | undefined,
  fetchBackwardsFromCursor: boolean
): UrlConfig {
  const urlPath = `${environmentUrls.apiGatewayUrl}/fiat-paid-access-service/v1/purchase/list-by-user?limit=${limit}&cursor=${cursor}&fetchBackwardsFromCursor=${fetchBackwardsFromCursor}`;
  return { url: urlPath, withCredentials: true };
}

function getLicensingHelpUrl(): string {
  return 'https://create.roblox.com/docs/ip-licensing/creators/';
}

function getCreatorHubTransactionsUrl(groupId?: number | string, userId?: number | string): string {
  const url = `https://create.${environmentUrls.domain}/dashboard/transactions`;
  // Pass the context so Creator Hub switches to it on arrival rather than restoring whichever
  // creator the visitor last had selected there: `groupId` for a group, `userId` for the
  // personal context. The two are mutually exclusive; a group takes precedence when both exist.
  if (groupId) {
    return `${url}?groupId=${groupId}`;
  }
  if (userId) {
    return `${url}?userId=${userId}`;
  }
  return url;
}

function getCheckHasFiatPaidAccessPurchaseUrl(): UrlConfig {
  const urlPath = `${environmentUrls.apiGatewayUrl}/fiat-paid-access-service/v1/purchase/check-by-user`;
  return { url: urlPath, withCredentials: true };
}

export {
  getTransactionsUrl,
  getRevenueSummaryUrl,
  getUsedTransactionTypesUrl,
  getBuyRobuxUrl,
  getParentalControlsUrl,
  getCurrencyUrl,
  getEconomyMetadataUrl,
  getTwoStepVerificationUrl,
  getSalesReportDownloadUrl,
  getParentInfoUrl,
  getFiatPaidAccessPurchasesUrl,
  getLicensingHelpUrl,
  getCheckHasFiatPaidAccessPurchaseUrl,
  getCreatorHubTransactionsUrl
};
