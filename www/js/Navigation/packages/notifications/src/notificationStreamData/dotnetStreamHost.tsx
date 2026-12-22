import { DeepLinkService, DeviceMeta, GameLauncher, Guac, Intl } from "Roblox";
import { cryptoUtil } from "core-roblox-utilities";
import { userId as getUserId } from "@rbx/core-scripts/meta/user";
import { TranslationProvider, queryClient } from "@rbx/core-scripts/react";
import { QueryClientProvider } from "@tanstack/react-query";
import ExperimentationService from "@rbx/experimentation/service";
import { TrustedFriendsModal } from "@rbx/friends-common";
import {
  DefaultThumbnailSize,
  Thumbnail2d,
  ThumbnailFormat,
  ThumbnailTypes,
} from "roblox-thumbnails";
import type { ReportAbuseConfigResponse } from "../sendrNotificationStream/types/NotificationTemplateTypes";
import { translations } from "../sendrNotificationStream/components/component.json";
import { NotificationLocalizationProvider } from "../sendrNotificationStream/context/NotificationLocalizationProvider";
import LegacyNotificationTemplate from "../sendrNotificationStream/components/templates/LegacyNotificationTemplate";
import { readStreamCtaTreatment, streamCtaLayer, streamCtaProject } from "./streamCtaExperiment";
import type {
  NotificationStreamHost,
  StreamThumbnailProps,
  StreamTrustedFriendsModalProps,
} from "./streamHost";

const DotnetStreamThumbnail = ({
  type,
  targetId,
  containerClass,
  includeProfileFrame,
}: StreamThumbnailProps) => (
  <Thumbnail2d
    type={ThumbnailTypes[type]}
    size={DefaultThumbnailSize}
    format={ThumbnailFormat.webp}
    targetId={targetId}
    containerClass={containerClass}
    includeProfileFrame={includeProfileFrame}
  />
);

const DotnetTrustedFriendsModal = ({
  userId,
  linkTokens,
  onClose,
}: StreamTrustedFriendsModalProps) => (
  <TranslationProvider config={translations}>
    <QueryClientProvider client={queryClient}>
      <TrustedFriendsModal open userId={userId} linkTokens={linkTokens} onClose={onClose} />
    </QueryClientProvider>
  </TranslationProvider>
);

export const dotnetNotificationStreamHost: NotificationStreamHost = {
  Thumbnail: DotnetStreamThumbnail,
  getLocale: () => {
    try {
      return new Intl().getLocale() || undefined;
    } catch {
      return undefined;
    }
  },
  formatFullDate: date => new Intl().getDateTimeFormatter().getFullDate(date),
  joinMultiplayerGame: rootPlaceId => {
    GameLauncher?.joinMultiplayerGame(rootPlaceId, true, false);
  },
  parseDeepLink: path => DeepLinkService.parseDeeplink(path),
  navigateToDeepLink: path => DeepLinkService.navigateToDeepLink(path),
  getReportAbuseConfig: () => Guac.callBehaviour<ReportAbuseConfigResponse>("report-abuse-ui"),
  callGuacBehaviour: name => Guac.callBehaviour(name),
  getDeviceMeta: () => (DeviceMeta ? DeviceMeta() : null),
  getCurrentUserId: () => getUserId()?.toString() ?? "",
  getStreamCtaAssignment: async userId => {
    const ixp = new ExperimentationService();
    await ixp.getAllValuesForLayer(streamCtaLayer, streamCtaProject);
    const treatment = readStreamCtaTreatment(
      ixp.getLayerEnrollment(streamCtaLayer, streamCtaProject),
      userId,
    );
    if (treatment !== undefined) {
      return {
        treatment,
        logExposure: () => ixp.logLayerExposure(streamCtaLayer, streamCtaProject),
      };
    }
    return undefined;
  },
  hashStringWithSha256: value => cryptoUtil.hashStringWithSha256(value),
  TrustedFriendsModal: DotnetTrustedFriendsModal,
  TranslationBoundary: NotificationLocalizationProvider,
  LegacyNotificationTemplate,
};
