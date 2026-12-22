import React, { useEffect, useRef } from "react";
import { Redirect, useHistory } from "react-router-dom";
import { useTranslation } from "react-utilities";
import { authenticatedUser } from "header-scripts";
import { Button } from "react-style-guide";
import { ProgressCircle } from "@rbx/foundation-ui";
import { SettingsSurfaceError } from "@rbx/account-settings-entry-points/settingsSurface";
import { useGetEmailsQuery } from "../../../apis/accountSettingsApi";
import privacyTranslationConstants from "../../constants/contentConstants/privacyTranslationConstants";
import commonTranslationConstants from "../../constants/contentConstants/commonTranslationConstants";
import {
  accountDataRequestPages,
  privacySettingCategoryPages,
} from "../../constants/privacy/privacyConstants";
import { rightToAccessHelpPageUrl } from "../../constants/urlConstants";
import PrivacySettingName from "../../../../enums/privacy/PrivacySettingName";
import privacyEventService from "../../services/eventServices/privacyEventService";
import useAccessRequestHistory from "../../hooks/useAccessRequestHistory";
import useStandardDataRequest from "../../hooks/useStandardDataRequest";
import DataRequestHistoryList from "./DataRequestHistoryList";
import { AccountActionSection } from "./AccountDeactivationAndDeletion";

const requestPagePath =
  privacySettingCategoryPages[PrivacySettingName.AccountDataDeactivationAndDeletion].path;
const createRequestPath = accountDataRequestPages[PrivacySettingName.CreateDataRequest].path;

function DataRequestHistory(): JSX.Element {
  const { translate } = useTranslation();
  const history = useHistory();
  const userId = authenticatedUser.id!;
  const requests = useAccessRequestHistory(userId);
  const { data: emails, isLoading: emailsLoading } = useGetEmailsQuery();
  const verifiedEmail = emails?.verifiedEmail ?? "";
  const [standardDataRequestModals, openStandardDataRequest] =
    useStandardDataRequest(verifiedEmail);

  // No verified email to send the data to: today's request page explains how to add one.
  const noVerifiedEmail = !emailsLoading && !verifiedEmail;
  const hasVerifiedEmail = !emailsLoading && !!verifiedEmail;

  // Count a view once per page load, only when the user stays and rows or "no requests" show:
  // not while it loads, not on an error, and not when the server has the history off.
  const isHistoryShown =
    hasVerifiedEmail &&
    (requests.status === "ready" ||
      (requests.status === "partial" && requests.accessRequests.length > 0));
  const hasCountedViewRef = useRef(false);
  useEffect(() => {
    if (isHistoryShown && !hasCountedViewRef.current) {
      hasCountedViewRef.current = true;
      privacyEventService.authPageloadSettingsRequestAccountDataHistory();
    }
  }, [isHistoryShown]);

  if (noVerifiedEmail) {
    return <Redirect to={requestPagePath} />;
  }

  const loading = (
    <div className="flex w-full justify-center py-8">
      <ProgressCircle
        ariaLabel={translate(commonTranslationConstants.loading)}
        size="Medium"
        variant="Indeterminate"
      />
    </div>
  );
  // The description names the email the data goes to, so wait for it, like the selection page.
  if (emailsLoading) {
    return loading;
  }

  // The server has the history and group selection off for this user. Offer the standard request
  // here instead of leaving: the settings page's Request data button would only open this page.
  if (requests.status === "off") {
    return (
      <React.Fragment>
        <AccountActionSection
          label={translate(privacyTranslationConstants.requestAccountDataHeading)}
          inputId="btn-request-account-data"
          buttonText={translate(privacyTranslationConstants.requestAccountDataBtnText)}
          description={translate(privacyTranslationConstants.requestAccountDataBody)}
          // No click event here: the settings row already sent it when it opened this page, and one
          // request should count once.
          onButtonClick={openStandardDataRequest}
          isDisabled={!verifiedEmail}
        />
        {standardDataRequestModals}
      </React.Fragment>
    );
  }

  // Create request always opens the selection page, whatever the history shows. The history
  // lists failed and aborted requests as in progress, but the server only refuses a new
  // request while one is running; the selection page shows the one-open-request pop-up then.
  const onCreateRequest = () => {
    history.push(`${createRequestPath}?from=history`);
  };

  let body: React.ReactNode;
  if (requests.status === "loading") {
    body = loading;
  } else if (requests.status === "error") {
    // Never "no requests": the history is unknown, not empty.
    body = <SettingsSurfaceError onRetry={requests.retry} />;
  } else if (requests.status === "partial") {
    // The server stopped early: show the rows it sent, and Try again for the rest.
    body = (
      <React.Fragment>
        {requests.accessRequests.length > 0 && (
          <DataRequestHistoryList accessRequests={requests.accessRequests} isWholeHistory={false} />
        )}
        <SettingsSurfaceError onRetry={requests.retry} />
      </React.Fragment>
    );
  } else {
    body = <DataRequestHistoryList accessRequests={requests.accessRequests} />;
  }

  return (
    <div className="flex flex-col gap-large">
      <div className="flex items-start justify-between gap-large">
        {/* Underlined so the link doesn't rely on color alone. */}
        <div
          className="text-body-medium content-default"
          dangerouslySetInnerHTML={{
            __html: translate(privacyTranslationConstants.requestAccountDataConfirmationBody, {
              recipientEmail: verifiedEmail,
              openDetailsTag: `<a class="text-link underline" target="_blank" rel="noreferrer" href="${rightToAccessHelpPageUrl}">`,
              closeDetailsTag: "</a>",
            }),
          }}
        />
        <Button
          size={Button.sizes.medium}
          variant={Button.variants.primary}
          width={Button.widths.default}
          onClick={onCreateRequest}
        >
          {translate(privacyTranslationConstants.createDataRequestBtnText)}
        </Button>
      </div>
      {body}
      {/* Mounted in every state, so a pop-up opened from the standard request stays open. */}
      {standardDataRequestModals}
    </div>
  );
}

export default DataRequestHistory;
