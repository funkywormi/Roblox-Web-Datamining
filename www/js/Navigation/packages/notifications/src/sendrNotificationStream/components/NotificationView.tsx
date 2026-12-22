import { useContext } from "react";
import {
  NotificationTemplateProps,
  NotificationLayoutType,
} from "../types/NotificationTemplateTypes";
import { SendrTemplateContext } from "../context/SendrTemplateContext";
import { getNotificationStreamHost } from "../../notificationStreamData/streamHost";

import FoundationNotificationTemplate from "./templates/FoundationNotificationTemplate";
import type { JSX } from "react";

export const NotificationView = (notificationProps: NotificationTemplateProps): JSX.Element => {
  const useFoundationTemplate = useContext(SendrTemplateContext);

  const { LegacyNotificationTemplate } = getNotificationStreamHost();
  let CurrentTemplate;
  if (useFoundationTemplate || !LegacyNotificationTemplate) {
    CurrentTemplate = FoundationNotificationTemplate;
  } else {
    switch (notificationProps.currentState.layoutKey) {
      case NotificationLayoutType.Default:
      default:
        CurrentTemplate = LegacyNotificationTemplate;
        break;
    }
  }

  const handleActions = notificationProps.isReadOnly ? undefined : notificationProps.handleActions;
  return <CurrentTemplate {...notificationProps} handleActions={handleActions} />;
};

export default NotificationView;
