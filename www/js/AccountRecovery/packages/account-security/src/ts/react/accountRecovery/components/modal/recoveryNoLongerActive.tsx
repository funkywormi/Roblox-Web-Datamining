import React, { Fragment } from "react";
import { Modal } from "react-style-guide";
import { Button } from "@rbx/foundation-ui";
import useAccountRecoveryContext from "../../hooks/useAccountRecoveryContext";
import ModalState from "../../store/modalState";
import { AccountRecoveryAction, AccountRecoveryActionType } from "../../store/action";
import { ModalStateAndProps } from "../../constants/types";
import { RecoveryState } from "../../../../common/request/types/accountRecovery";
import ComponentState from "../../store/componentState";

// Where the user can review what the remaining post-recovery steps would have changed.
const SECURITY_SETTINGS_PATH = "/my/account#!/security";

/**
 * Ends the post-recovery steps once the backend reports that a newer recovery
 * of the account superseded this session. Every remaining step would fail the
 * same way, so the open modal is replaced by this notice instead of moving on.
 *
 * `shouldRestartRecovery` is for a failed 2SV removal in a 2SV recovery:
 * settings can't remove 2SV without passing it, so the user has to start over.
 * Acknowledging the notice then returns to the first recovery step.
 */
export const showRecoveryNoLongerActive = (
  dispatch: (action: AccountRecoveryAction) => void,
  modalStateAndProps: ModalStateAndProps,
  shouldRestartRecovery = false,
): void => {
  if (modalStateAndProps.modalState === ModalState.NONE) return;
  dispatch({
    type: AccountRecoveryActionType.SET_MODAL_STATE,
    modalState: ModalState.RECOVERY_NO_LONGER_ACTIVE,
    additionalModalProps: {
      shouldRestartRecovery,
      onPasswordResetSuccess: modalStateAndProps.additionalModalProps.onPasswordResetSuccess,
    },
  });
};

/**
 * Notice for a superseded recovery session. Acknowledging it either ends the
 * flow at security settings, to review the skipped changes, or goes back to
 * the first recovery step when the user has to start recovery again.
 */
const ModalRecoveryNoLongerActive: React.FC = () => {
  const {
    state: { modalStateAndProps, resources },
    dispatch,
  } = useAccountRecoveryContext();

  if (modalStateAndProps.modalState !== ModalState.RECOVERY_NO_LONGER_ACTIVE) {
    return <Fragment />;
  }

  const { shouldRestartRecovery, onPasswordResetSuccess } = modalStateAndProps.additionalModalProps;

  // Keeps `recover2sv`, so the new recovery is a 2SV recovery again. Everything
  // else goes back to its initial value: the finished session can't be reused,
  // and request-recovery doesn't overwrite the selected account when the new
  // identifier matches several accounts, so the old one must not carry over.
  const restartRecovery = () => {
    dispatch({ type: AccountRecoveryActionType.SET_RECOVERY_SESSION_ID, recoverySessionId: "" });
    dispatch({
      type: AccountRecoveryActionType.SET_CONTINUING_RECOVERY,
      continuingRecovery: false,
    });
    dispatch({ type: AccountRecoveryActionType.SET_USER_ID_TO_RECOVER, userIdToRecover: null });
    dispatch({
      type: AccountRecoveryActionType.SET_USER_NAMES,
      username: null,
      combinedName: null,
    });
    dispatch({
      type: AccountRecoveryActionType.SET_MODAL_STATE,
      modalState: ModalState.NONE,
      additionalModalProps: null,
    });
    dispatch({
      type: AccountRecoveryActionType.SET_COMPONENT_STATE,
      recoverySessionState: RecoveryState.AccountIdentifierRequired,
      componentState: ComponentState.IDENTIFIER_INPUT,
      additionalComponentProps: null,
    });
  };

  return (
    <div data-testid="recovery-no-longer-active-modal">
      <Modal.Body>
        <div className="recovery-confirmation-body">
          <span className="text-heading-small content-emphasis">
            {resources.Heading.SomethingWentWrong}
          </span>
          <span className="text-body-medium content-muted">
            {shouldRestartRecovery
              ? resources.Message.Error.RestartRecovery
              : resources.Message.Error.RecoveryNoLongerActive}
          </span>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <div className="modal-modern-footer-buttons">
          <Button
            variant="Emphasis"
            size="Medium"
            className="modal-modern-footer-button"
            onClick={() =>
              shouldRestartRecovery
                ? restartRecovery()
                : onPasswordResetSuccess(SECURITY_SETTINGS_PATH)
            }
          >
            {resources.Action.Ok}
          </Button>
        </div>
      </Modal.Footer>
    </div>
  );
};

export default ModalRecoveryNoLongerActive;
