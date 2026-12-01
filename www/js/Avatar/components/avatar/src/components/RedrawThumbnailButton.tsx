import React, { useCallback, useState } from "react";
import { useTranslations } from "@rbx/www-common/i18n";
import { Link } from "@rbx/foundation-ui";
import reportAXError from "@rbx/catalog/analytics/reportAXError";
import AvatarAPIService from "../services/avatarAPIService";
import { useSystemFeedback } from "../contexts/SystemFeedbackContext";
import avatarConstants from "../constants/avatarConstants";
import parseError from "../utils/parseErrorUtil";
import { getAvatarApiErrors } from "../utils/avatarEditingError.utils";
import { trackEditAttempted, trackEditFailed, trackEditSucceeded } from "../observability";

interface RedrawThumbnailButtonProps {
  forceRefreshThumbnail: () => void;
}

function RedrawThumbnailButton({
  forceRefreshThumbnail,
}: RedrawThumbnailButtonProps): React.ReactElement {
  const translate = useTranslations("Feature.Avatar");
  const systemFeedback = useSystemFeedback();

  const [redrawFloodchecked, setRedrawFloodchecked] = useState(false);

  const redrawThumbnail = useCallback(() => {
    trackEditAttempted("redraw");
    AvatarAPIService.redrawThumbnail().then(
      () => {
        trackEditSucceeded("redraw");
        forceRefreshThumbnail();
      },
      (response: unknown) => {
        const firstError = getAvatarApiErrors(response)?.[0];

        const floodchecked =
          firstError &&
          // The API can return the code as a number or a string.
          (String(firstError.code) === "1" ||
            firstError.message?.toLowerCase() === "too many requests");
        if (floodchecked) {
          // Count rate-limited redraws as failures too, with the reason.
          trackEditFailed("redraw", response, "floodchecked");
          systemFeedback.error(avatarConstants.thumbnail.redrawFloodchecked);
          setRedrawFloodchecked(true);

          setTimeout(() => {
            setRedrawFloodchecked(false);
          }, avatarConstants.thumbnail.waitForThumbnailRegenerationInSeconds * 1000);
        } else {
          reportAXError({
            itemName: "RedrawThumbnailError",
            counterName: "AvatarEditorError",
            log: parseError(response),
          });
          trackEditFailed("redraw", response);
          systemFeedback.error(avatarConstants.thumbnail.redrawThumbnailFailed);
        }
      },
    );
  }, [forceRefreshThumbnail, systemFeedback]);

  return (
    <div className="redraw-avatar">
      {!redrawFloodchecked ? (
        <span>{translate("Label.AskIfLoadingCorrectly")}</span>
      ) : (
        <span>{translate("Label.RedrawUnavailable")}</span>
      )}
      <Link
        as="button"
        variant="Standalone"
        underline="always"
        className="redraw-link"
        disabled={redrawFloodchecked}
        onClick={redrawThumbnail}
      >
        {translate("Action.Redraw")}
      </Link>
    </div>
  );
}

export default RedrawThumbnailButton;
