import React, { Fragment } from "react";
import type { TranslateFunction } from "@rbx/core-scripts/legacy/react-utilities";
import { SimpleModal } from "@rbx/core-ui/legacy/react-style-guide";
import LoginUrlService from "../services/LoginUrlService";

export function FavoritesLoggedInModal({
  showModal,
  onModalClose,
  isSaveRenameEnabled,
  translate,
}: {
  showModal: boolean;
  onModalClose: () => void;
  isSaveRenameEnabled: boolean;
  translate: TranslateFunction;
}): JSX.Element {
  const onLoginPressed = () => {
    window.location.href = LoginUrlService.getLoginUrl();
  };

  const modalBody = (
    <p className="NotLoggedInModalBody">
      {isSaveRenameEnabled
        ? translate("Description.LoginRequiredToSave")
        : translate("DescriptionLoginRequired")}
    </p>
  );

  return (
    <SimpleModal
      show={showModal}
      title={translate("LabelLoginRequired")}
      body={modalBody}
      actionButtonShow
      actionButtonText={translate("ActionLogin")}
      neutralButtonText={translate("ActionCancel")}
      onAction={onLoginPressed}
      onClose={onModalClose}
      onNeutral={onModalClose}
    />
  );
}

export default FavoritesLoggedInModal;
