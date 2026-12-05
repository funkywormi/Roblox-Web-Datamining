import { EconomyMetadata, GroupRevenueSummary } from '../../../../ts';

const plus = (left: number | undefined, right: number | undefined): number | undefined => {
  if (left === undefined) {
    return right;
  }
  if (right === undefined) {
    return left;
  }
  return left + right;
};

export const getGroupRevenueTotal = (
  revenueSummary: GroupRevenueSummary | undefined,
  economyMetadata: EconomyMetadata | undefined
): number | undefined =>
  [
    revenueSummary?.itemSaleRobux,
    revenueSummary?.groupPayoutRobux,
    revenueSummary?.creatorRewardsPayoutRobux,
    revenueSummary?.immersiveAdPayouts,
    revenueSummary?.subscriptionPayouts,
    -1 * Number(revenueSummary?.subscriptionClawbacks),
    economyMetadata?.isGroupCommissionsPageEnabled ? revenueSummary?.commissionRobux : 0
  ].reduce(plus);

export const formatNumber = (value: unknown): string => {
  if ((typeof value !== 'string' && typeof value !== 'number') || Number.isNaN(Number(value))) {
    return '';
  }
  const number = Number(value);
  const sign = number < 0 ? '-' : '';
  if (!Number.isFinite(number)) {
    return `${sign}∞`;
  }
  return `${sign}${Math.abs(number).toLocaleString('en-US', { maximumFractionDigits: 3 })}`;
};
