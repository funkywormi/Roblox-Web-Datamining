import React, { useState } from "react";
import { Loading } from "react-style-guide";
import { currentUserHasVerifiedBadge, fetchTranslations } from "roblox-badges";
import { QueryStatus } from "@reduxjs/toolkit/dist/query";
import { useTranslation } from "react-utilities";
import { TextInput } from "@rbx/foundation-ui";
import {
  ChallengeAbandonedError,
  IModalService,
  useSettingsInfoModal,
  useSettingsModal,
  useSnackbar,
} from "@rbx/user-settings";
import commonTranslationConstants from "../../../userSettings/constants/contentConstants/commonTranslationConstants";
import accountInfoTranslationConstants from "../../../userSettings/constants/contentConstants/accountInfoTranslationConstants";
import { robuxIcon } from "../../../userSettings/constants/usernameConstants";
import { usernameValidateErrorCodeToStringKeys } from "../../../userSettings/constants/errorCodeToStringKeyMappings";
import { hybridNavigation, hybridEvents } from "../../../userSettings/utils/hybridViewUtils";
import { useUpdateUsernameMutation, useValidateUsernameMutation } from "../../../apis/authApi";

const useChangeUsernameModal = (
  hasFreeNameChange: boolean | undefined,
  usernameChangePrice?: number,
  basePrice?: number,
  hasDiscount?: boolean,
  isPriceLoading?: boolean,
  isPriceError?: boolean,
): [JSX.Element, IModalService] => {
  const price = usernameChangePrice;
  const { translate } = useTranslation();

  // Paid username changes depend on the API-driven price. Rather than falling
  // back to a hardcoded default when the price query is loading or fails,
  // surface a loading or error state so the user never purchases at a price
  // that may not reflect their actual (possibly discounted) cost.
  const isPriceUnavailable = !hasFreeNameChange && (isPriceError || price == null);

  const [errorTranslationKey, setErrorTranslationKey] = useState("");
  const [newUsername, setNewUsername] = useState("");

  const [updateUsernameMutation, updateUserNameStatus] = useUpdateUsernameMutation();
  const [validateUsernameMutation] = useValidateUsernameMutation();
  const { snackbarService } = useSnackbar();

  const { changeUsername } = accountInfoTranslationConstants;

  const clearState = () => {
    setErrorTranslationKey("");
    setNewUsername("");
  };

  const onDismiss = () => {
    clearState();
    hybridNavigation(hybridEvents.closeUpdateUsernameModal);
  };

  const getUsernameErrorMessage = () => {
    if (errorTranslationKey) {
      return translate(errorTranslationKey);
    }
    return "";
  };

  const [successModal, successModalService] = useSettingsInfoModal(
    translate(commonTranslationConstants.modal.success.title),
    translate(changeUsername.changeUsernameSuccessDescription),
    translate(commonTranslationConstants.modal.submitButtonText),
    translate(commonTranslationConstants.modal.closeBtn),
  );

  const validateUsername = async (username: string) => {
    if (username) {
      try {
        const response = await validateUsernameMutation(username).unwrap();
        setErrorTranslationKey(
          response
            ? usernameValidateErrorCodeToStringKeys[response.code]
            : commonTranslationConstants.unknownError,
        );
      } catch (error) {
        setErrorTranslationKey(error as string);
      }
    } else {
      setErrorTranslationKey(changeUsername.enterUsernameLabel);
    }
  };

  const submitChangeUsername = async () => {
    try {
      await updateUsernameMutation(newUsername).unwrap();
      successModalService.open();
      hybridNavigation(hybridEvents.updateUsernameModalSuccess);
      clearState();
    } catch (error) {
      clearState();
      // Ignore challenge abandons for errors.
      if (error !== ChallengeAbandonedError) {
        // Use system feedback to display error since username change modal closes on submit
        snackbarService.warning(translate(error as string));
      }
    }
  };

  const hasVerifiedBadge = currentUserHasVerifiedBadge();
  const verifiedBadgeUsernameChangeWarning =
    fetchTranslations().translatedVerifiedBadgeUsernameChangeText;

  const priceLabel =
    hasDiscount && basePrice != null ? (
      <span
        dangerouslySetInnerHTML={{
          __html: translate(changeUsername.changeUsernamePriceDescription, {
            robuxIcon,
            price: `<span style="text-decoration:line-through;opacity:0.5">${basePrice}</span> ${price}`,
          }),
        }}
      />
    ) : (
      <span
        dangerouslySetInnerHTML={{
          __html: translate(changeUsername.changeUsernamePriceDescription, {
            robuxIcon,
            price,
          }),
        }}
      />
    );

  const renderChangeUsernameBody = (): JSX.Element => {
    if (!hasFreeNameChange && isPriceLoading) {
      return <Loading />;
    }
    if (isPriceUnavailable) {
      return (
        <p className="text-body-medium text-alert">
          {translate(commonTranslationConstants.modal.error.body)}
        </p>
      );
    }
    return (
      <TextInput
        id="desired-username-text-box"
        name="username"
        size="Medium"
        autoComplete="off"
        label={
          hasFreeNameChange ? translate(changeUsername.changeUsernameFreeDescription) : priceLabel
        }
        value={newUsername}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          setNewUsername(e.target.value);
          // eslint-disable-next-line @typescript-eslint/no-floating-promises
          validateUsername(e.target.value);
        }}
        hasError={getUsernameErrorMessage() !== ""}
        error={getUsernameErrorMessage() !== "" ? getUsernameErrorMessage() : undefined}
        helperText={
          hasVerifiedBadge
            ? verifiedBadgeUsernameChangeWarning
            : translate(changeUsername.disclaimer)
        }
      />
    );
  };

  const [changeUsernameModal, changeUsernameModalService] = useSettingsModal({
    translatedTitle: translate(changeUsername.modalTitle),
    translatedBody: renderChangeUsernameBody(),
    translatedActionButtonText: translate(
      hasFreeNameChange ? commonTranslationConstants.updateAction : changeUsername.buyBtn,
    ),
    translatedCloseLabel: translate(commonTranslationConstants.modal.closeBtn),
    disableActionButton:
      getUsernameErrorMessage() !== "" ||
      newUsername === "" ||
      (!hasFreeNameChange && isPriceLoading) ||
      isPriceUnavailable ||
      updateUserNameStatus.status === QueryStatus.pending ||
      updateUserNameStatus.status === QueryStatus.fulfilled,
    onAction: () => {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      submitChangeUsername();
    },
    onDismiss,
    size: "Medium",
  });

  const modals = (
    <React.Fragment>
      {changeUsernameModal}
      {successModal}
    </React.Fragment>
  );

  return [modals, changeUsernameModalService];
};

export default useChangeUsernameModal;
