import React from "react";
import { Button, Notification } from "@rbx/foundation-ui";
import { getRelativeTimeMaxDays } from "../../../utils/relativeTime";
import {
  ButtonStyle,
  NotificationTemplateProps,
  VisualItemButton,
  VisualItemMetaAction,
  VisualItemText,
  VisualItemThumbnail,
  VisualItemType,
} from "../../types/NotificationTemplateTypes";
import FoundationSendrMedia from "../FoundationSendrMedia";
import FoundationSendrKebab from "../FoundationSendrKebab";
import isVisualItemAbuseReport from "../../utils/isVisualItemAbuseReport";
import { formatText } from "../../utils/labelUtils";
import { openNotificationStreamAbuseReport } from "../../utils/notificationStreamWindowHost";
import { getStreamCtaVariant } from "../../utils/streamCtaVariant";
import { useStreamCtaTreatment } from "../../utils/useStreamCtaExperiment";
import eventConstants from "../../constants/eventConstants";
import type { JSX } from "react";

const buttonStyleClass: Record<ButtonStyle, string> = {
  [ButtonStyle.Primary]: "sendr-notification-button--primary",
  [ButtonStyle.Secondary]: "sendr-notification-button--secondary",
  [ButtonStyle.Growth]: "sendr-notification-button--growth",
  [ButtonStyle.Alert]: "sendr-notification-button--alert",
};

export const FoundationNotificationTemplate = ({
  currentState,
  eventTime,
  handleActions,
  handleEventStreamClickEvent,
  toggleMetaActions,
  isReadOnly,
  notificationData,
}: NotificationTemplateProps): JSX.Element => {
  const { visualItems } = currentState;
  const thumbnailItem: VisualItemThumbnail | undefined = visualItems[VisualItemType.Thumbnail]?.[0];
  const textBody: VisualItemText | undefined = visualItems[VisualItemType.TextBody]?.[0];
  const buttons: Array<VisualItemButton> = visualItems[VisualItemType.Button] ?? [];
  const metaActions: Array<VisualItemMetaAction> = visualItems[VisualItemType.MetaAction] ?? [];

  const eventTimeString = eventTime
    ? getRelativeTimeMaxDays(new Date(eventTime), new Date())
    : undefined;

  const showKebab = metaActions.length > 0 && !isReadOnly;
  // The card has two action slots; only rendered buttons can trigger assignment.
  const [firstButton, secondButton] = isReadOnly ? [] : buttons;
  const ctaTreatment = useStreamCtaTreatment(
    [firstButton, secondButton].some(
      button => getStreamCtaVariant(button?.buttonVariant, true) !== undefined,
    ),
  );
  const cardClickable = Boolean(textBody?.actions?.length) && !isReadOnly && Boolean(handleActions);

  const onMetaSelect = (action: VisualItemMetaAction): void => {
    if (isVisualItemAbuseReport(action) && notificationData) {
      handleEventStreamClickEvent(
        eventConstants.ReportNotificationOpen,
        action.visualItemType,
        action.clientEventsPayload,
        undefined,
        notificationData.bundleIndex,
        notificationData.bundleId,
      );
      openNotificationStreamAbuseReport({
        displayState: {
          currentState,
          eventTime,
          handleActions,
          handleEventStreamClickEvent,
          toggleMetaActions,
        },
        notificationData,
      });
    } else if (handleActions) {
      handleActions(action);
    }
  };

  const kebab = showKebab ? (
    <FoundationSendrKebab
      actions={metaActions}
      onSelect={onMetaSelect}
      onOpen={() =>
        handleEventStreamClickEvent(
          eventConstants.OpenMetaActionsEvent,
          VisualItemType.MetaActionsButton,
          undefined,
          undefined,
          notificationData?.bundleIndex,
        )
      }
      onDismiss={() =>
        handleEventStreamClickEvent(
          eventConstants.CloseMetaActionsEvent,
          VisualItemType.MetaActionsButton,
          undefined,
          undefined,
          notificationData?.bundleIndex,
          notificationData?.bundleId,
        )
      }
      ariaLabel="Notification options"
    />
  ) : null;

  const actionButton = (button: VisualItemButton): JSX.Element => {
    const ctaVariant = getStreamCtaVariant(button.buttonVariant, ctaTreatment === true);
    const legacyStyle =
      ctaVariant === "Alert"
        ? buttonStyleClass[ButtonStyle.Alert]
        : ctaVariant === undefined
          ? buttonStyleClass[button.buttonStyle]
          : "";
    return (
      <Button
        className={`fill basis-0 sendr-notification-button ${legacyStyle}`}
        variant={ctaVariant === "SoftEmphasis" ? ctaVariant : "Standard"}
        size="Small"
        onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
          event.stopPropagation();
          handleActions?.(button);
        }}
      >
        {button.label.text}
      </Button>
    );
  };

  const primaryAction =
    ctaTreatment === undefined ? (
      <span aria-hidden="true" className="sendr-notification-button-placeholder" />
    ) : firstButton ? (
      actionButton(firstButton)
    ) : undefined;

  return (
    <Notification
      className="notification-card-tight"
      style={{ textAlign: "start", cursor: cardClickable ? "pointer" : undefined }}
      media={thumbnailItem ? <FoundationSendrMedia thumbnailItem={thumbnailItem} /> : undefined}
      title={
        textBody?.title ? <React.Fragment>{formatText(textBody.title)}</React.Fragment> : undefined
      }
      description={textBody?.label ? formatText(textBody.label) : undefined}
      trailingAction={kebab}
      primaryAction={primaryAction}
      secondaryAction={
        ctaTreatment !== undefined && secondButton ? actionButton(secondButton) : undefined
      }
      timestamp={eventTimeString}
      onClick={cardClickable && textBody ? () => handleActions?.(textBody) : undefined}
    />
  );
};

export default FoundationNotificationTemplate;
