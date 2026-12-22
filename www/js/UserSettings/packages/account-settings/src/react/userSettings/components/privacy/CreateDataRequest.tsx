import React from "react";
import { Redirect, useHistory, useLocation } from "react-router-dom";
import { useTranslation } from "react-utilities";
import { authenticatedUser } from "header-scripts";
import { ProgressCircle } from "@rbx/foundation-ui";
import { ChallengeAbandonedError } from "@rbx/user-settings";
import useSettingsModal, {
  useSettingsInfoModal,
} from "../../../common/hooks/modals/useSettingsModal";
import { useGetAccessRequestsQuery, useRequestUserDataMutation } from "../../../apis/privacyApi";
import { useGetEmailsQuery } from "../../../apis/accountSettingsApi";
import privacyTranslationConstants, {
  getOptionalDataGroup,
} from "../../constants/contentConstants/privacyTranslationConstants";
import commonTranslationConstants from "../../constants/contentConstants/commonTranslationConstants";
import {
  accountDataRequestPages,
  privacySettingCategoryPages,
} from "../../constants/privacy/privacyConstants";
import PrivacySettingName from "../../../../enums/privacy/PrivacySettingName";
import privacyEventService from "../../services/eventServices/privacyEventService";
import { SettingsSurfaceError } from "@rbx/account-settings-entry-points/settingsSurface";
import DataGroupSelection from "./DataGroupSelection";

const requestPagePath =
  privacySettingCategoryPages[PrivacySettingName.AccountDataDeactivationAndDeletion].path;
const historyPagePath = accountDataRequestPages[PrivacySettingName.DataRequests].path;

function CreateDataRequest(): JSX.Element {
  const { translate } = useTranslation();
  const history = useHistory();
  const userId = authenticatedUser.id!;
  const {
    data: accessRequests,
    isLoading,
    isError,
    refetch,
  } = useGetAccessRequestsQuery({ userId });
  const [requestUserData, { isLoading: isSubmitting }] = useRequestUserDataMutation();
  const { data: emails, isLoading: emailsLoading } = useGetEmailsQuery();
  const verifiedEmail = emails?.verifiedEmail ?? "";

  const { search } = useLocation();
  // Opened from the history in this visit: go back to it, so Back doesn't return to the picker.
  // The marker is in the URL because the settings app's hash router drops push state. A reload or
  // a new tab (not a push) replaces this page with the history instead.
  const openedFromHistory =
    history.action === "PUSH" && new URLSearchParams(search).get("from") === "history";
  const leave = () => (openedFromHistory ? history.goBack() : history.replace(historyPagePath));

  const [errorModal, errorModalService] = useSettingsInfoModal(
    commonTranslationConstants.modal.error.title,
    commonTranslationConstants.modal.error.body,
  );
  // A request is already open: the history shows it.
  const [ongoingModal, ongoingModalService] = useSettingsModal({
    titleResourceId: privacyTranslationConstants.privacyRequestOngoingHeading,
    bodyResourceId: privacyTranslationConstants.privacyRequestOngoingBody,
    size: "sm",
    actionButtonTextResourceId: commonTranslationConstants.ok,
    onAction: leave,
    onHide: leave,
  });
  const [receivedModal, receivedModalService] = useSettingsModal({
    titleResourceId: privacyTranslationConstants.requestAccountDataReceivedHeading,
    translatedBody: translate(privacyTranslationConstants.requestAccountDataReceivedBody),
    size: "sm",
    actionButtonTextResourceId: commonTranslationConstants.ok,
    neutralButtonTextResourceId: undefined,
    onAction: leave,
    onHide: leave,
  });

  const offered =
    accessRequests?.offered_bundles.filter(id => getOptionalDataGroup(id) !== undefined) ?? [];
  const groupsReadFailed = isError && !accessRequests;

  const handleSubmit = async (bundles: string[]): Promise<void> => {
    privacyEventService.authButtonClickSettingsRequestAccountDataConfirm();
    if (groupsReadFailed) {
      privacyEventService.authButtonClickSettingsRequestAccountDataGroupsUnavailable();
    }
    try {
      await requestUserData({ userId, bundles }).unwrap();
      privacyEventService.authButtonClickSettingsRequestAccountDataConfirmSuccess();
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
  };

  // No verified email to send the data to: today's request page explains how to add one.
  if (!emailsLoading && !verifiedEmail) {
    return <Redirect to={requestPagePath} />;
  }

  const description = (
    <React.Fragment>
      {translate(privacyTranslationConstants.chooseDataToIncludeDescription)}{" "}
      {translate(privacyTranslationConstants.requestAccountDataDeliveryDescription, {
        recipientEmail: verifiedEmail,
      })}
    </React.Fragment>
  );

  return (
    <React.Fragment>
      {isLoading || emailsLoading ? (
        <div className="flex w-full justify-center py-8">
          <ProgressCircle
            ariaLabel={translate(commonTranslationConstants.loading)}
            size="Medium"
            variant="Indeterminate"
          />
        </div>
      ) : (
        <React.Fragment>
          {/* If the groups can't be read, still let the user request the standard packet. */}
          {groupsReadFailed && (
            <SettingsSurfaceError className="padding-bottom-large" onRetry={refetch} />
          )}
          <DataGroupSelection
            offered={offered}
            description={description}
            isSubmitting={isSubmitting}
            onSubmit={bundles => {
              handleSubmit(bundles).catch(() => undefined);
            }}
            onCancel={leave}
          />
        </React.Fragment>
      )}
      {receivedModal}
      {ongoingModal}
      {errorModal}
    </React.Fragment>
  );
}

export default CreateDataRequest;
