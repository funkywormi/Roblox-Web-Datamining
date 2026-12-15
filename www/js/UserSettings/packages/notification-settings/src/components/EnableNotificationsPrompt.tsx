import { JSX, useEffect, useState } from "react";
import { Banner, Button, Icon } from "@rbx/foundation-ui";
import { useTranslation } from "@rbx/core-scripts/react";
import { getDeviceMeta } from "@rbx/core-scripts/meta/device";
import { isPushEnabled } from "../services/notificationService";
import { getPushNotificationUpsellEnabled } from "../services/guacService";
import translationConstants from "../constants/translationConstants";

export const EnableNotificationsPrompt = (): JSX.Element | null => {
  const { translate } = useTranslation();
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const checkEligibility = async () => {
      try {
        const deviceInfo = getDeviceMeta();
        if (!deviceInfo?.isAndroidDevice && !deviceInfo?.isIosDevice) return;

        const [upsellEnabled, pushEnabled] = await Promise.all([
          getPushNotificationUpsellEnabled(),
          isPushEnabled(),
        ]);

        if (!cancelled && upsellEnabled && !pushEnabled) {
          setShowPrompt(true);
        }
      } catch {
        // Silently fail — don't show upsell if anything goes wrong
      }
    };

    // eslint-disable-next-line no-void
    void checkEligibility();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!showPrompt) return null;

  const hybrid = (window as { Roblox?: { Hybrid?: Roblox["Hybrid"] } }).Roblox?.Hybrid;

  const handleEnable = () => {
    if (hybrid?.Push?.pushPermissionTrigger) {
      hybrid.Push.pushPermissionTrigger("enableAuthorizationForUser");
      setShowPrompt(false);
    }
  };

  return (
    <Banner
      className="margin-top-medium margin-bottom-small [&_div]:max-width-full"
      type="Informative"
      density="Default"
      title={translate(translationConstants.turnOnPushNotificationsHeading)}
      description={translate(translationConstants.pushUpsellDescription)}
      leading={<Icon name="icon-regular-bell" size="Large" />}
      actions={
        // Only the app webview exposes the push permission bridge; a mobile browser can't act on it.
        hybrid?.Push?.pushPermissionTrigger ? (
          <Button variant="SoftEmphasis" size="Small" onClick={handleEnable}>
            {translate(translationConstants.actionTurnOn)}
          </Button>
        ) : undefined
      }
    />
  );
};

export default EnableNotificationsPrompt;
