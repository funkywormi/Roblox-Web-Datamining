import environmentUrls from '@rbx/environment-urls';
import * as httpService from '@rbx/core-scripts/http';
import SummaryTimeFrame from '../enums/SummaryTimeFrame';
import GroupRevenueSummary from '../interfaces/GroupRevenueSummary';

function getGroupRevenueSummaryUrl(
  groupId: string,
  timeFrame: SummaryTimeFrame
): { url: string; withCredentials: boolean } {
  const urlPath = `${environmentUrls.apiGatewayUrl}/transaction-records/v1/groups/${groupId}/revenue/summary/${timeFrame}`;
  return { url: urlPath, withCredentials: true };
}

async function getGroupRevenueSummary(
  groupId: string,
  timeFrame: SummaryTimeFrame
): Promise<GroupRevenueSummary> {
  const response = await httpService.get<GroupRevenueSummary>(
    getGroupRevenueSummaryUrl(groupId, timeFrame)
  );
  return response.data;
}

export { getGroupRevenueSummaryUrl, getGroupRevenueSummary };
