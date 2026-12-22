import { useEffect, useState } from "react";
import {
  getNotificationStreamHost,
  type NotificationStreamHost,
} from "../../notificationStreamData/streamHost";
import type { StreamCtaAssignment } from "../../notificationStreamData/streamCtaExperiment";

type Session = {
  host: NotificationStreamHost;
  userId: string;
  settled?: Promise<void>;
  assignment?: StreamCtaAssignment | null;
  exposed: boolean;
};

const assignmentTimeoutMs = 1_500;
let activeSession: Session | undefined;

const resolveAssignment = (
  lookup: () => Promise<StreamCtaAssignment | undefined> | undefined,
): Promise<StreamCtaAssignment | null> =>
  new Promise(resolve => {
    const timer = setTimeout(resolve, assignmentTimeoutMs, null);
    const finish = (assignment?: StreamCtaAssignment): void => {
      clearTimeout(timer);
      resolve(assignment ?? null);
    };
    Promise.resolve()
      .then(lookup)
      .then(finish, () => finish());
  });

export const useStreamCtaTreatment = (hasVariantButtons: boolean): boolean | undefined => {
  const host = getNotificationStreamHost();
  const { getStreamCtaAssignment } = host;
  const userId = getStreamCtaAssignment ? host.getCurrentUserId() : "";
  const device = getStreamCtaAssignment ? host.getDeviceMeta() : null;
  const enabled =
    hasVariantButtons &&
    /^[1-9]\d*$/.test(userId) &&
    device?.isDesktop === true &&
    !device.isInApp &&
    !device.isStudio;
  const [, refresh] = useState(0);
  const renderedSession =
    enabled && activeSession?.host === host && activeSession.userId === userId
      ? activeSession
      : undefined;
  const renderedAssignment = renderedSession?.assignment;

  useEffect(() => {
    const isCurrent = (): boolean =>
      getNotificationStreamHost() === host &&
      (!getStreamCtaAssignment || host.getCurrentUserId() === userId);
    if (!isCurrent()) {
      return;
    }
    if (activeSession?.userId !== userId || activeSession.host !== host) {
      activeSession = undefined;
    }
    if (!enabled || !getStreamCtaAssignment) {
      return;
    }
    activeSession ??= { host, userId, exposed: false };
    const session = activeSession;
    session.settled ??= resolveAssignment(() =>
      isCurrent() ? getStreamCtaAssignment(userId) : undefined,
    ).then(assignment => {
      session.assignment = assignment;
    });
    let active = true;
    session.settled.then(() => {
      if (active && activeSession === session && isCurrent()) {
        refresh(value => value + 1);
      }
    });
    return () => {
      active = false;
    };
  }, [enabled, getStreamCtaAssignment, host, userId]);

  useEffect(() => {
    const session = renderedSession;
    if (
      !renderedAssignment ||
      !session ||
      session !== activeSession ||
      session.exposed ||
      getNotificationStreamHost() !== host ||
      host.getCurrentUserId() !== userId
    ) {
      return;
    }
    try {
      renderedAssignment.logExposure();
      session.exposed = true;
    } catch {
      // Another committed CTA can retry an exposure that failed synchronously.
    }
  }, [host, renderedAssignment, renderedSession, userId]);

  return enabled && renderedAssignment === undefined
    ? undefined
    : renderedAssignment?.treatment === true;
};
