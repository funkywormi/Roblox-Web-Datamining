import {
  jsClientDeviceIdentifier,
  authenticatedUser,
} from "@rbx/core-scripts/legacy/header-scripts";
import { sendEventWithTarget, targetTypes } from "@rbx/core-scripts/event-stream";
import { getDeviceMeta } from "@rbx/core-scripts/meta/device";
import { getUrlWithQueries } from "@rbx/core-scripts/util/url";
import { generateRandomUuid } from "@rbx/core-lib/uuid";
import { start, endSuccess } from "@rbx/www-common/event-tracker";
import {
  isJoinAttemptIdEnabled,
  resolveGameLauncher,
  type PageGameLauncher,
} from "@rbx/www-common/game-launch";

import attributionUtils, { AttributionType } from "../../../ts/common/utils/attributionUtils";
import trackerClient, {
  PrivateServerEventContext,
  PrivateServerEventType,
} from "../analytics/privateServerLogging";
import serverListConstants from "../constants/serverListConstants";
import type { ServerListJoinTelemetry } from "./serverListJoinTelemetry";

const { isIE11 } = jsClientDeviceIdentifier;
const { serverListTypes } = serverListConstants;

const deviceMeta = getDeviceMeta();
const deviceType = deviceMeta?.deviceType;
const isUWPApp = deviceMeta?.isUWPApp ?? false;
const isInApp = deviceMeta?.isInApp ?? false;
const isChromeOs = deviceMeta?.isChromeOs ?? false;

export const getPlaceIdFromUrl = (): number | null => {
  const reg = /\/games\/(\d+)\//g;
  const match = reg.exec(window.location.pathname);
  return match?.[1] ? +match[1] : null;
};

// The Next.js host's launcher or .NET's window.Roblox.GameLauncher; does nothing on a page with neither.
const launchGame = (join: (launcher: PageGameLauncher) => Promise<void>) => {
  const launcher = resolveGameLauncher();
  if (launcher != null) {
    // eslint-disable-next-line no-void, @rbx/promises/prefer-query-mutation -- imperative launch; the launcher's host reports failures
    void join(launcher);
  }
};

export const shouldUseGameLaunchInterface = () => {
  return (
    (deviceType === "computer" && !isUWPApp && !isChromeOs) ||
    (deviceType === "tablet" && isIE11) ||
    isUWPApp
  );
};

export const getJoinScript = (
  placeId: number,
  { instanceId, accessCode }: { instanceId: string | null; accessCode: string },
  serverListType: string,
  players: Array<{ id: number | null; playerToken: string }>,
  ownedByPlayer: boolean,
  universeId: number,
  telemetry?: ServerListJoinTelemetry,
): (() => void) => {
  const startTime = performance.now();
  start(PrivateServerEventType.PRIVATE_SERVER_JOIN);
  const gamePlayIntentContext = `${serverListType}ServerListJoin`;
  const getCommonEventParams = () => ({
    universeId,
    placeId,
    pid: placeId, // We send both placeId and pid since different tables might process either field
    joinAttemptId: isJoinAttemptIdEnabled() ? generateRandomUuid() : undefined,
  });

  const sendPlayGameClickedEvent = (commonEventParams: ReturnType<typeof getCommonEventParams>) => {
    const privateServerParams =
      serverListType === serverListTypes.Vip.key
        ? { isPrivateServerJoin: true, isServerOwnedByPlayer: ownedByPlayer }
        : {};
    const properties = {
      attributionId: attributionUtils.getAttributionId(AttributionType.GameDetailReferral),
      ...commonEventParams,
      ...privateServerParams,
    };
    sendEventWithTarget("playGameClicked", gamePlayIntentContext, properties, targetTypes.WWW);
    if (telemetry) {
      sendEventWithTarget(
        "serverListJoin",
        gamePlayIntentContext,
        {
          ...commonEventParams,
          gameInstanceId: instanceId ?? undefined,
          serverListType,
          ...telemetry,
        },
        targetTypes.WWW,
      );
    }
  };

  if (shouldUseGameLaunchInterface()) {
    return () => {
      const commonEventParams = getCommonEventParams();
      const { joinAttemptId } = commonEventParams;
      sendPlayGameClickedEvent(commonEventParams);
      sendEventWithTarget(
        "gamePlayIntent",
        gamePlayIntentContext,
        {
          lType: "protocol",
          // EventStream only allows string | number | boolean | undefined (not null).
          refuid: undefined,
          pg: "gameDetail",
          ...commonEventParams,
        },
        targetTypes.WWW,
      );

      if (serverListType === serverListTypes.friend.key) {
        trackerClient.sendEvent(
          PrivateServerEventType.PRIVATE_SERVER_JOIN,
          PrivateServerEventContext.GAME_TAB,
          String(performance.now() - startTime),
        );
        endSuccess(PrivateServerEventType.PRIVATE_SERVER_JOIN);
        const friendPlayer = players.find(
          player => player.id !== null && player.id !== authenticatedUser.id,
        );
        if (!friendPlayer?.id) {
          return;
        }
        launchGame(launcher =>
          launcher.followPlayerIntoGame({
            userId: friendPlayer.id,
            joinAttemptId,
            joinAttemptOrigin: gamePlayIntentContext,
          }),
        );
        return;
      }

      // accessCode must be checked first in the case of joining a live private server instance
      if (accessCode) {
        trackerClient.sendEvent(
          PrivateServerEventType.PRIVATE_SERVER_JOIN,
          PrivateServerEventContext.GAME_TAB,
          String(performance.now() - startTime),
        );
        endSuccess(PrivateServerEventType.PRIVATE_SERVER_JOIN);
        launchGame(launcher =>
          launcher.joinPrivateGame({
            placeId,
            accessCode,
            linkCode: "",
            joinAttemptId,
            joinAttemptOrigin: joinAttemptId == null ? undefined : gamePlayIntentContext,
          }),
        );
        return;
      }

      if (instanceId) {
        trackerClient.sendEvent(
          PrivateServerEventType.PRIVATE_SERVER_JOIN,
          PrivateServerEventContext.GAME_TAB,
          String(performance.now() - startTime),
        );
        endSuccess(PrivateServerEventType.PRIVATE_SERVER_JOIN);
        launchGame(launcher =>
          launcher.joinGameInstance({
            placeId,
            gameId: instanceId,
            isPlayTogetherGame: false,
            joinAttemptId,
            joinAttemptOrigin: joinAttemptId == null ? undefined : gamePlayIntentContext,
          }),
        );
      }
    };
  }
  let url = "";
  if (isInApp) {
    url = getUrlWithQueries("/games/start", { placeId });
  } else {
    url = `robloxmobile://placeID=${placeId}`;
  }
  if (instanceId) {
    url += `&gameInstanceId=${instanceId}`;
  }

  if (accessCode) {
    url += `&accessCode=${accessCode}`;
  }

  return () => {
    const commonEventParams = getCommonEventParams();
    const { joinAttemptId } = commonEventParams;
    sendPlayGameClickedEvent(commonEventParams);
    window.location.href = joinAttemptId
      ? `${url}&joinAttemptId=${joinAttemptId}&joinAttemptOrigin=${gamePlayIntentContext}`
      : url;
  };
};

export const canCreatePrivateGameServer = (
  servers: Array<{ owner: { id: number } }>,
  privateServerLimit: number,
) => {
  let serverLimit = privateServerLimit;
  servers.forEach(({ owner }: { owner: { id: number } }) => {
    if (owner.id === authenticatedUser.id) {
      serverLimit -= 1;
    }
  });
  return serverLimit > 0;
};
