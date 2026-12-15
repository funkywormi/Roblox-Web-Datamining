import environmentUrls from '@rbx/environment-urls';
import { formatSeoName } from '@rbx/core-scripts/format/string';
import TransactionItemType from '../enums/TransactionItemType';
import TransactionItem from '../interfaces/TransactionItem';
import Agent from '../interfaces/Agent';
import AgentType from '../enums/AgentType';

function getItemUrl(item: TransactionItem | null | undefined): string | null {
  if (!item) return null;
  switch (item.type) {
    case TransactionItemType.Asset:
      // Paid-access games are returned as Asset but are really places. /catalog/{id} no
      // longer redirects to /games/{id}, so link to the experience page when place details
      // are present; otherwise fall back to the catalog page for ordinary assets.
      if (item.place && item.place.placeId) {
        return `${environmentUrls.websiteUrl}/games/${item.place.placeId}/${formatSeoName(
          item.place.name
        )}`;
      }
      return `${environmentUrls.websiteUrl}/catalog/${item.id}/${formatSeoName(item.name ?? '')}`;
    case TransactionItemType.GamePass:
      return `${environmentUrls.websiteUrl}/game-pass/${item.id}/${formatSeoName(item.name ?? '')}`;
    case TransactionItemType.Bundle:
      return `${environmentUrls.websiteUrl}/bundles/${item.id}/${formatSeoName(item.name ?? '')}`;
    case TransactionItemType.DeveloperProduct:
    case TransactionItemType.PrivateServer:
    case TransactionItemType.Place:
      if (item.place) {
        return `${environmentUrls.websiteUrl}/games/${item.place.placeId}/${formatSeoName(
          item.place.name
        )}`;
      }
      return null;
    default:
      return null;
  }
}

function getPlaceUrl(item: TransactionItem | null | undefined): string | null {
  if (!item) return null;
  if (item.place && item.place.placeId && item.place.name) {
    return `${environmentUrls.websiteUrl}/games/${item.place.placeId}/${formatSeoName(item.place.name)}`;
  }
  return null;
}

function getAgentProfileUrl(agent: Agent | null | undefined): string | null {
  if (!agent) return null;
  switch (agent.type) {
    case AgentType.Group:
      return `${environmentUrls.websiteUrl}/groups/${agent.id}/${formatSeoName(agent.name)}#!/about`;
    case AgentType.User:
    default:
      return `${environmentUrls.websiteUrl}/users/${agent.id}/profile`;
  }
}

export default {
  getItemUrl,
  getPlaceUrl,
  getAgentProfileUrl
};
