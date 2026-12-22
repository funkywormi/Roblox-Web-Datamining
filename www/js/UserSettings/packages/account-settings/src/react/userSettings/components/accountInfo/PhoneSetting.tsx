import { useEffect } from "react";
import { useTranslation } from "react-utilities";
import { UpsellService } from "Roblox";
import { QueryStatus } from "@reduxjs/toolkit/dist/query";
import { useSnackbar } from "@rbx/user-settings";
import { SettingsInfoRow } from "@rbx/account-settings-entry-points/settingsComponents";
import accountInfoTranslationConstants from "../../constants/contentConstants/accountInfoTranslationConstants";
import commonTranslationConstants from "../../constants/contentConstants/commonTranslationConstants";
import { accountSettingsPageOrigin } from "../../constants/phoneConstants";
import { useGetPhoneQuery } from "../../../apis/accountInformationApi";
import { useGetUserSettingsAndOptionsQuery } from "../../../apis/userSettingsApi";

export const PhoneNumberSetting = (): JSX.Element | null => {
  const {
    data: phoneInfo,
    refetch: refetchPhoneInfo,
    status: phoneInfoStatus,
    isLoading,
  } = useGetPhoneQuery();
  const { refetch: refetchUserSettingsAndOptions } = useGetUserSettingsAndOptionsQuery();

  const { translate } = useTranslation();
  const { snackbarService } = useSnackbar();

  useEffect(() => {
    if (phoneInfoStatus === QueryStatus.rejected) {
      snackbarService.warning(translate(commonTranslationConstants.unknownError));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneInfoStatus]);

  const onEditPhoneNumber = () => {
    UpsellService.renderPhoneUpsell({
      onClose: () => {
        setTimeout(async () => {
          await refetchPhoneInfo();
          await refetchUserSettingsAndOptions();
        }, 1000); // delay refetch since delete takes some time to propogate
      },
      origin: accountSettingsPageOrigin,
      existingPhoneNumber: phoneInfo?.phone,
    });
  };

  const { changePhone } = accountInfoTranslationConstants;
  const isVerified = phoneInfo?.isVerified ?? false;

  // The phone upsell mounts into `phoneRootElementId`, which `AccountInfo` renders outside its
  // list.
  return isLoading ? null : (
    <SettingsInfoRow
      idPrefix="account-info-phone"
      label={translate(changePhone.phoneLabel)}
      value={isVerified && phoneInfo?.phone ? phoneInfo.phone : translate(changePhone.noneLabel)}
      badges={isVerified ? [{ label: translate(changePhone.verifiedPhoneLabel) }] : []}
      actions={[
        {
          label: translate(isVerified ? changePhone.updatePhoneLabel : changePhone.addPhoneLabel),
          icon: "icon-regular-pencil-square",
          onClick: onEditPhoneNumber,
        },
      ]}
    />
  );
};

export default PhoneNumberSetting;
