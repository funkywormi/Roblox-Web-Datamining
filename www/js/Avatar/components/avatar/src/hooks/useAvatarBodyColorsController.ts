import React, { useCallback, useEffect, useRef, useState } from "react";
import reportAXError from "@rbx/catalog/analytics/reportAXError";
import { trackEditAttempted, trackEditFailed, trackEditSucceeded } from "../observability";

import { BodyColorsStateV2 } from "../types";
import { useSystemFeedback } from "../contexts/SystemFeedbackContext";
import { DEFAULT_AVATAR_BODY_COLORS_V2 } from "../utils/avatarBodyColors.constants";
import avatarConstants from "../constants/avatarConstants";
import AvatarAPIService from "../services/avatarAPIService";
import parseError from "../utils/parseErrorUtil";
import { isAvatarEditingDisabledError } from "../utils/avatarEditingError.utils";
import { trackAvatarEdit, AvatarEditorTrackingEvents } from "../utils/axTracking";

// A burst of color picks within this window is sent as one save with the final colors.
export const BODY_COLORS_SAVE_DEBOUNCE_MS = 250;

const useAvatarBodyColorsController = (): {
  bodyColors: BodyColorsStateV2;
  setBodyColors: React.Dispatch<React.SetStateAction<BodyColorsStateV2>>;
  setShouldUpdateAvatarBodyColors: React.Dispatch<React.SetStateAction<boolean>>;
  settledSaveCount: number;
} => {
  const [bodyColors, setBodyColors] = useState<BodyColorsStateV2>(DEFAULT_AVATAR_BODY_COLORS_V2);
  const [shouldUpdateAvatarBodyColors, setShouldUpdateAvatarBodyColors] = useState<boolean>(false);
  // Bumped when a save settles, so the thumbnail refreshes after it.
  const [settledSaveCount, setSettledSaveCount] = useState(0);

  const systemFeedback = useSystemFeedback();
  const systemFeedbackRef = useRef(systemFeedback);
  useEffect(() => {
    systemFeedbackRef.current = systemFeedback;
  }, [systemFeedback]);

  // Latest colors the user picked that have not been sent yet.
  const pendingColorsRef = useRef<BodyColorsStateV2 | null>(null);
  const isSaveInFlightRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Colors the server has; a failed save reverts to them.
  const savedColorsRef = useRef<BodyColorsStateV2>(DEFAULT_AVATAR_BODY_COLORS_V2);
  const queuedColorsRef = useRef<BodyColorsStateV2 | null>(null);
  const isMountedRef = useRef(true);

  // One save in flight at a time; picks made meanwhile are sent when it settles.
  const sendPendingBodyColors = useCallback(function send(): void {
    const colors = pendingColorsRef.current;
    if (!colors || isSaveInFlightRef.current || debounceTimerRef.current) {
      return;
    }
    pendingColorsRef.current = null;
    isSaveInFlightRef.current = true;

    trackAvatarEdit(AvatarEditorTrackingEvents.BodyColorChange);

    trackEditAttempted("bodyColor");
    AvatarAPIService.setBodyColors(colors)
      .then(() => {
        savedColorsRef.current = colors;
        trackEditSucceeded("bodyColor");
      })
      .catch((e: unknown) => {
        reportAXError({
          itemName: "UpdateBodyColorsError",
          counterName: "AvatarEditorError",
          log: parseError(e),
        });

        if (isAvatarEditingDisabledError(e)) {
          systemFeedbackRef.current.info(avatarConstants.page.avatarEditingDisabled);
        } else {
          trackEditFailed("bodyColor", e);
          systemFeedbackRef.current.error(avatarConstants.bodyColors.failedToUpdate);
        }
        // A newer pick will be sent next; otherwise show what the server still has.
        if (isMountedRef.current && !pendingColorsRef.current && !debounceTimerRef.current) {
          setBodyColors(savedColorsRef.current);
        }
      })
      .finally(() => {
        isSaveInFlightRef.current = false;
        if (isMountedRef.current) {
          setSettledSaveCount(count => count + 1);
        }
        send();
      });
  }, []);

  // Only user picks set the flag, so loading avatar details never sends a save.
  useEffect(() => {
    if (!shouldUpdateAvatarBodyColors) {
      if (bodyColors !== queuedColorsRef.current) {
        savedColorsRef.current = bodyColors;
      }
      return;
    }
    setShouldUpdateAvatarBodyColors(false);
    queuedColorsRef.current = bodyColors;
    pendingColorsRef.current = bodyColors;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      sendPendingBodyColors();
    }, BODY_COLORS_SAVE_DEBOUNCE_MS);
  }, [bodyColors, shouldUpdateAvatarBodyColors, sendPendingBodyColors]);

  // On unmount, send a change still waiting on the debounce rather than dropping it.
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        sendPendingBodyColors();
      }
    };
  }, [sendPendingBodyColors]);

  return {
    bodyColors,
    setBodyColors,
    setShouldUpdateAvatarBodyColors,
    settledSaveCount,
  };
};

export default useAvatarBodyColorsController;
