import React from "react";
import { useTranslation } from "react-utilities";
import { authenticatedUser } from "header-scripts";
import { ChallengeAbandonedError } from "@rbx/user-settings";
import useSettingsModal, { useSettingsInfoModal } from "../../common/hooks/modals/useSettingsModal";
import { useRequestUserDataMutation } from "../../apis/privacyApi";
import privacyTranslationConstants from "../constants/contentConstants/privacyTranslationConstants";
import commonTranslationConstants from "../constants/contentConstants/commonTranslationConstants";
import { rightToAccessHelpPageUrl } from "../constants/urlConstants";
import privacyEventService from "../services/eventServices/privacyEventService";

/**
 * The standard account data request, with no group selection: a confirmation pop-up that sends
 * the request, then the received, one-open-request or error pop-up. Returns the pop-ups to render
 * and a function that opens the confirmation.
 */
const useStandardDataRequest = (verifiedEmail: string): [JSX.Element, () => void] => {
  const { translate } = useTranslation();
  const [requestUserDataMutation] = useRequestUserDataMutation();

  const [errorModal, errorModalService] = useSettingsInfoModal(
    commonTranslationConstants.modal.error.title,
    commonTranslationConstants.modal.error.body,
  );
  const [ongoingModal, ongoingModalService] = useSettingsModal({
    titleResourceId: privacyTranslationConstants.privacyRequestOngoingHeading,
    bodyResourceId: privacyTranslationConstants.privacyRequestOngoingBody,
    size: "sm",
    actionButtonTextResourceId: commonTranslationConstants.ok,
  });
  const [receivedModal, receivedModalService] = useSettingsModal({
    titleResourceId: privacyTranslationConstants.requestAccountDataReceivedHeading,
    translatedBody: translate(privacyTranslationConstants.requestAccountDataReceivedBody),
    size: "sm",
    actionButtonTextResourceId: commonTranslationConstants.ok,
    neutralButtonTextResourceId: undefined,
    onAction: () => {
      receivedModalService.close();
    },
  });
  const [confirmationModal, confirmationModalService] = useSettingsModal({
    titleResourceId: privacyTranslationConstants.requestAccountDataConfirmationHeading,
    translatedBody: (
      <span
        dangerouslySetInnerHTML={{
          __html: translate(privacyTranslationConstants.requestAccountDataConfirmationBody, {
            recipientEmail: verifiedEmail,
            openDetailsTag: `<a class="text-link" target="_blank" rel="noreferrer" href=${rightToAccessHelpPageUrl}>`,
            closeDetailsTag: "</a>",
          }),
        }}
      />
    ),
    size: "sm",
    actionButtonTextResourceId: privacyTranslationConstants.requestAccountDataBtnText,
    neutralButtonTextResourceId: commonTranslationConstants.cancel,
    onAction: async () => {
      privacyEventService.authButtonClickSettingsRequestAccountDataConfirm();
      try {
        await requestUserDataMutation({ userId: authenticatedUser.id! }).unwrap();
        privacyEventService.authButtonClickSettingsRequestAccountDataConfirmSuccess();
        confirmationModalService.close();
        receivedModalService.open();
      } catch (error) {
        if (error === ChallengeAbandonedError) {
          return;
        }
        if ((error as { status?: number }).status === 409) {
          ongoingModalService.open();
        } else {
          errorModalService.open();
        }
      }
    },
  });

  const modals = (
    <React.Fragment>
      {confirmationModal}
      {receivedModal}
      {ongoingModal}
      {errorModal}
    </React.Fragment>
  );
  return [modals, confirmationModalService.open];
};

export default useStandardDataRequest;
