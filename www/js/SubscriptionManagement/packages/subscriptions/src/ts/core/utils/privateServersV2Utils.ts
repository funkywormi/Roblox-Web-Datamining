import { type PrivateServer, SubscriptionStatus } from "@rbx/client-private-servers-api-v2/v2";
import type { MyPrivateServerResponse } from "../types/privateServerTypes";

/** Maps a v2 private server onto the row shape the page renders for v1. */
export const mapPrivateServerV2ToResponse = (server: PrivateServer): MyPrivateServerResponse => {
  const discounts = server.renewalPrice?.discounts ?? [];
  return {
    active: server.joinEnabled,
    expirationDate: server.expirationTime,
    privateServerId: server.id,
    name: server.serverName,
    ownerId: server.ownerUserId,
    ownerName: server.ownerUsername,
    placeId: server.rootPlaceId,
    priceInRobux: server.renewalPrice?.priceInRobux ?? null,
    universeId: server.universeId,
    universeName: server.universeName,
    willRenew: server.status === SubscriptionStatus.Active && server.hasPurchaseSchedule,
    // v1 only returned this for its own cancel flow; nothing on this page reads it.
    purchaseScheduleId: null,
    totalDiscountAmountInRobux:
      discounts.length > 0 ? discounts.reduce((sum, discount) => sum + discount.amount, 0) : null,
    metadata: { privateServerSubscriptionTags: server.metadataTags },
  };
};
