import React, { useEffect, useRef, useState } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Icon,
  ProgressCircle,
} from "@rbx/foundation-ui";
import { Thumbnail2d, ThumbnailTypes, ThumbnailAvatarHeadshotSize } from "@rbx/thumbnails";
import { useTranslations } from "@rbx/www-common/i18n";
import type { TUserData } from "@rbx/authentication-common/types/accountSelectorTypes";
import {
  confirmLinkCandidate,
  getLinkCandidateError,
  loadLinkCandidates,
  type LinkCandidateChoice,
  type LinkCandidateError,
} from "../services/ssoLinkCandidateService";
import {
  sendLinkCandidateEvent,
  type LinkCandidateEvent,
  type SsoLinkCandidateAttempt,
} from "../services/ssoTelemetryService";
import {
  SSO_LINK_2SV_CONTAINER_ID,
  SsoLinkStepUpContent,
  getLinkConfirmEvent,
  useSsoLinkStepUp,
  type StepUpAccount,
} from "./SsoLinkStepUp";
import "../css/ssoLinkCandidatePicker.css";

// The provider address is only for display; it is never submitted or reported.
type SsoLinkCandidate = TUserData & { providerEmail?: string };

type PickerState =
  | { kind: "loading" }
  | {
      kind: "choose";
      users: SsoLinkCandidate[];
      selectedId: number | null;
      error?: "StepUpFailed" | "Unknown";
    }
  | {
      kind: "error";
      error: LinkCandidateError;
      users?: SsoLinkCandidate[];
    };

type Props = {
  attempt: SsoLinkCandidateAttempt;
  onExit: () => void;
  onSuccess: (createNew: boolean) => void;
};

const SsoLinkCandidatePicker = ({ attempt, onExit, onSuccess }: Props): React.JSX.Element => {
  const t = useTranslations("Authentication.Login");
  const tCommon = useTranslations("CommonUI.Controls");
  const [state, setState] = useState<PickerState>({ kind: "loading" });
  // `working` renders the busy state; `submitting` guards synchronously against a second submit
  // landing before that render.
  const [working, setWorking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const submitting = useRef(false);
  const twoStepContainer = useRef<HTMLDivElement>(null);
  const providerName = attempt.provider === "apple" ? "Apple" : "Google";
  const title = t("Header.YouAlreadyHaveAnAccount");
  const users =
    state.kind === "choose" ? state.users : state.kind === "error" ? (state.users ?? []) : [];
  const selectedId = state.kind === "choose" ? state.selectedId : null;
  const retryError = state.kind === "choose" ? state.error : undefined;
  const canCreateNew =
    state.kind === "choose" || (state.kind === "error" && state.users !== undefined);

  useEffect(() => {
    let active = true;
    loadLinkCandidates().then(
      ({ users: candidates, email }) => {
        if (!active) return;
        const users = candidates.map(user => ({
          ...user,
          ...(email ? { providerEmail: email } : {}),
        }));
        setState({
          kind: "choose",
          users,
          selectedId: users.length === 1 ? (users[0]?.id ?? null) : null,
        });
      },
      (error: unknown) => {
        if (active) setState({ kind: "error", error: getLinkCandidateError(error) });
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    sendLinkCandidateEvent(attempt, "impression");
  }, [attempt]);

  const reportEvent = (event: LinkCandidateEvent, afterFailure = false): void => {
    sendLinkCandidateEvent(attempt, event, afterFailure);
  };

  const endConfirmation = (): void => {
    submitting.current = false;
    setWorking(false);
  };

  /** A confirm for `choice` failed with `code` and isn't (or is no longer) a step-up. */
  const showConfirmFailure = (choice: LinkCandidateChoice, code: LinkCandidateError): void => {
    // A wrong or expired step and an unclassified failure leave the token usable, so the same
    // account can be confirmed again.
    if (
      state.kind === "choose" &&
      "userId" in choice &&
      (code === "StepUpFailed" || code === "Unknown")
    ) {
      setState({ ...state, error: code });
      return;
    }
    const remainingUsers =
      "userId" in choice &&
      (code === "AccountAlreadyHasProvider" || code === "AccountHasOtherSsoProvider")
        ? users.filter(user => user.id !== choice.userId)
        : users;
    setState({ kind: "error", error: code, users: remainingUsers });
  };

  const stepUp = useSsoLinkStepUp({
    twoStepContainer,
    reportEvent: event => reportEvent(event),
    onSuccess: () => onSuccess(false),
    onFailure: (account: StepUpAccount, code) => showConfirmFailure({ userId: account.id }, code),
  });
  const stepUpActive = stepUp.session?.view != null;
  const busy = working || stepUp.working || stepUp.isTwoStepOpen;

  const requestExit = (): void => {
    if (submitting.current || busy) return;
    reportEvent("exit");
    setLeaving(true);
  };

  const finishExit = (): void => {
    if (submitting.current || busy) return;
    reportEvent("exitConfirmed", state.kind === "error" || stepUp.session?.locked === true);
    onExit();
  };

  const handleLeaveDialogOpenChange = (nextOpen: boolean): void => {
    if (!nextOpen) setLeaving(false);
  };

  const confirm = (choice: LinkCandidateChoice): void => {
    if (submitting.current || busy) return;
    if ("createNew" in choice ? !canCreateNew : state.kind !== "choose") return;
    submitting.current = true;
    setWorking(true);
    if (state.kind === "choose" && state.error) setState({ ...state, error: undefined });
    const createNew = "createNew" in choice;
    if (createNew) reportEvent("createNew");
    else if (state.kind === "choose" && state.users.length === 1) reportEvent("selection");
    confirmLinkCandidate(choice).then(
      () => {
        reportEvent("confirmSuccess");
        onSuccess(createNew);
      },
      (error: unknown) => {
        const code = getLinkCandidateError(error);
        const account =
          "userId" in choice ? users.find(user => user.id === choice.userId) : undefined;
        // The picked account needs a sign-in (or only its 2-step verification) before it links.
        const startedStepUp = account !== undefined && stepUp.start(account, error);
        reportEvent(getLinkConfirmEvent(code, startedStepUp));
        if (!startedStepUp) showConfirmFailure(choice, code);
        endConfirmation();
      },
    );
  };

  return (
    <React.Fragment>
      <Dialog
        open={!stepUp.isTwoStepOpen}
        onOpenChange={nextOpen => {
          if (!nextOpen) requestExit();
        }}
        size="Medium"
        isModal
        hasCloseAffordance
        closeLabel={tCommon("Action.Close")}
      >
        <DialogContent
          className="sso-link-candidate-modal"
          overlayClassName="sso-link-candidate-overlay"
          onOpenAutoFocus={event => {
            // Start on the dialog so Close gets its focus ring when the user tabs to it.
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus({ preventScroll: true });
          }}
        >
          <div className="sso-link-candidate-content" aria-busy={state.kind === "loading" || busy}>
            {stepUpActive ? (
              <SsoLinkStepUpContent stepUp={stepUp} providerName={providerName} />
            ) : state.kind === "loading" ? (
              <div className="sso-link-candidate-loading">
                <DialogTitle hidden>{title}</DialogTitle>
                <ProgressCircle size="Medium" variant="Indeterminate" ariaLabel={title} />
              </div>
            ) : (
              <React.Fragment>
                <DialogTitle>{title}</DialogTitle>
                {users.length > 0 && (
                  <p>
                    {users.length === 1
                      ? t("Description.SsoLinkSingle", { provider: providerName })
                      : t("Description.SsoLinkMultiple", { provider: providerName })}
                  </p>
                )}
                {retryError && (
                  <p role="alert" className="sso-link-step-up-error">
                    {retryError === "StepUpFailed"
                      ? t("Response.SessionExpiredLoginAgain")
                      : t("Message.UnknownErrorTryAgain")}
                  </p>
                )}
                <div role="radiogroup" aria-label={title} className="sso-link-candidate-rows">
                  {users.map(user => (
                    <label
                      key={user.id}
                      className="sso-link-candidate-row"
                      data-selected={selectedId === user.id}
                      data-single={users.length === 1 && state.kind === "choose"}
                    >
                      <input
                        type="radio"
                        name="sso-link-account"
                        aria-label={user.name}
                        aria-describedby={
                          user.providerEmail ? `sso-link-provider-email-${user.id}` : undefined
                        }
                        checked={selectedId === user.id}
                        disabled={busy}
                        onChange={() => {
                          if (users.length > 1 && selectedId !== user.id) reportEvent("selection");
                          setState({ kind: "choose", users, selectedId: user.id });
                        }}
                      />
                      <Thumbnail2d
                        containerClass="sso-link-candidate-avatar"
                        type={ThumbnailTypes.avatarHeadshot}
                        targetId={user.id}
                        size={ThumbnailAvatarHeadshotSize.size150}
                      />
                      <span className="sso-link-candidate-details">
                        <span className="sso-link-candidate-username">{user.name}</span>
                        {user.providerEmail && (
                          <span
                            id={`sso-link-provider-email-${user.id}`}
                            className="sso-link-candidate-provider-email"
                            dir="auto"
                          >
                            {user.providerEmail}
                          </span>
                        )}
                      </span>
                    </label>
                  ))}
                </div>
                <div className="sso-link-candidate-actions">
                  <Button
                    variant="Emphasis"
                    size="Medium"
                    isDisabled={busy || selectedId === null}
                    onClick={() => {
                      if (selectedId !== null) confirm({ userId: selectedId });
                    }}
                  >
                    {t("Action.ContinueWithProvider", { provider: providerName })}
                  </Button>
                  <Button
                    variant="Standard"
                    size="Medium"
                    isDisabled={busy || !canCreateNew}
                    onClick={() => confirm({ createNew: true })}
                  >
                    {t("Action.CreateANewAccount")}
                  </Button>
                </div>
              </React.Fragment>
            )}
          </div>
          {/* Radix counts events through portals as inside the parent dialog when it owns
              the confirmation in the React tree. This prevents a touch from dismissing
              the picker after the confirmation closes on the same click. */}
          {leaving && (
            <Dialog
              open
              onOpenChange={handleLeaveDialogOpenChange}
              size="Medium"
              isModal
              hasCloseAffordance={false}
            >
              <DialogContent className="sso-link-candidate-exit-modal">
                <div className="sso-link-candidate-content">
                  <DialogTitle>
                    <span className="sso-link-candidate-warning" aria-hidden="true">
                      <Icon name="icon-filled-triangle-exclamation" size="Large" />
                    </span>
                    {t("Header.LeaveAccountSetup")}
                  </DialogTitle>
                  <p>{t("Description.LeaveAccountSetup")}</p>
                  <div className="sso-link-candidate-actions">
                    <Button variant="Emphasis" size="Medium" onClick={() => setLeaving(false)}>
                      {t("Action.ContinueSetup")}
                    </Button>
                    <Button variant="Standard" size="Medium" onClick={finishExit}>
                      {t("Action.Leave")}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </DialogContent>
      </Dialog>
      <div id={SSO_LINK_2SV_CONTAINER_ID} ref={twoStepContainer} />
    </React.Fragment>
  );
};

export default SsoLinkCandidatePicker;
