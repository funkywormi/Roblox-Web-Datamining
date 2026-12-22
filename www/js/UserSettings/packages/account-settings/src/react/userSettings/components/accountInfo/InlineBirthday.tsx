import React, { useEffect, useMemo } from "react";
import { useTranslation } from "react-utilities";
import {
  SettingsInfoRow,
  type SettingsInfoRowBadge,
} from "@rbx/account-settings-entry-points/settingsComponents";
import { ParentConsentType, ParentConsentSettingName } from "../../../../types/parentConsentsTypes";
import { useGetAccountInfoQuery } from "../../../apis/legacyAccountSettingsApi";
import { useGetBirthdateQuery } from "../../../apis/usersApi";
import useChangeBirthdateModal from "../../../common/hooks/modals/useChangeBirthdateModal";
import accountInfoTranslationConstants from "../../constants/contentConstants/accountInfoTranslationConstants";
import birthdayUtils from "../../utils/birthdayUtils";
import { useGetVerifiedAgeQuery } from "../../../apis/ageVerificationApi";
import { clearParentConsentCooldown } from "../../utils/parentalControls/parentalConsentUtils";
import accountInfoEventService from "../../services/eventServices/accountInfoEventService";
import useGetPendingParentalConsentRequest from "../../hooks/useGetPendingParentalConsentRequest";
import useCancelConsentRequestModal from "../../../common/hooks/modals/useCancelConsentRequestModal";
import commonTranslationConstants from "../../constants/contentConstants/commonTranslationConstants";
import { birthdateUpdateHelpArticle } from "../../constants/urlConstants";
import { minimumValidAge } from "../../constants/accountInfo/accountInfoConstants";
import { useGetSettingsUiPolicyQuery } from "../../../apis/universalAppConfigurationApi";

const { birthdate: birthdateTranslation } = accountInfoTranslationConstants;

export const InlineBirthday = (): JSX.Element => {
  const { translate } = useTranslation();

  const { data: accountInfo, isLoading } = useGetAccountInfoQuery();
  const { data: birthdate } = useGetBirthdateQuery();
  const { data: verifiedAge } = useGetVerifiedAgeQuery();
  const { data: uiPolicy } = useGetSettingsUiPolicyQuery();

  useEffect(() => {
    if (verifiedAge && accountInfo) {
      accountInfoEventService.authPageLoad(verifiedAge.isVerified, accountInfo.UserAbove13);
    }
  }, [verifiedAge, accountInfo]);
  const pendingBirthdateConsent = useGetPendingParentalConsentRequest(
    ParentConsentType.UpdateBirthdate,
  );

  const [changeAgeModal, changeAgeModalService] = useChangeBirthdateModal();

  const [cancelPendingConsentModal, cancelPendingConsentModalService] =
    useCancelConsentRequestModal({
      pendingConsent: pendingBirthdateConsent,
      translatedBody: (
        <p
          dangerouslySetInnerHTML={{
            __html: translate(birthdateTranslation.pendingConsent.body, {
              newBirthday: birthdayUtils.formatBirthdateFromISO(
                pendingBirthdateConsent?.consentData?.newBirthdate ?? "",
              ),
            }),
          }}
        />
      ),
      onSuccess: () => clearParentConsentCooldown(ParentConsentSettingName.NewBirthdate),
    });

  const changeBirthday = () => {
    if (pendingBirthdateConsent) {
      cancelPendingConsentModalService.open();
      accountInfoEventService.cancelPendingConsentModalLoad(
        verifiedAge?.isVerified ?? false,
        accountInfo?.UserAbove13 ?? false,
      );
    } else {
      accountInfoEventService.birthdayUpdateModalLoad(
        verifiedAge?.isVerified ?? false,
        accountInfo?.UserAbove13 ?? false,
      );
      changeAgeModalService.open();

      accountInfoEventService.birthdayUpdateBtnClick(
        verifiedAge?.isVerified ?? false,
        accountInfo?.UserAbove13 ?? false,
      );
    }
  };
  const age = birthdayUtils.calculateAge(birthdate);
  const hasOldEnoughBirthday = age >= minimumValidAge;
  const formattedBirthdate = birthdayUtils.isValidBirthdate(birthdate)
    ? birthdayUtils.formatBirthdate(birthdate)
    : "";

  // The birthday's status: a badge, or for an under-5 birthday, a message with a help link.
  const { badges, description } = useMemo((): {
    badges: SettingsInfoRowBadge[];
    description: React.ReactNode;
  } => {
    if (pendingBirthdateConsent) {
      return {
        badges: [{ label: translate(birthdateTranslation.pendingUpdateMessage) }],
        description: null,
      };
    }
    if (verifiedAge?.isVerified) {
      return {
        badges: [{ label: translate(birthdateTranslation.verifiedLabel) }],
        description: null,
      };
    }

    if (!hasOldEnoughBirthday) {
      const message = (
        <span data-testid="u5-message">
          {translate(birthdateTranslation.addBirthdayMessage)}
          &nbsp;
          <a
            className="text-link"
            href={birthdateUpdateHelpArticle}
            target="_blank"
            rel="noreferrer"
          >
            {translate(commonTranslationConstants.learnMore)}
          </a>
        </span>
      );
      return { badges: [], description: message };
    }
    if (uiPolicy?.displayVPCAgeVerifiedMetadata) {
      return {
        badges: [{ label: translate(birthdateTranslation.birthdateSetByYourParentDescription) }],
        description: null,
      };
    }
    return { badges: [], description: null };
  }, [pendingBirthdateConsent, verifiedAge, birthdate, uiPolicy?.displayVPCAgeVerifiedMetadata]);

  return (
    <React.Fragment>
      {!isLoading && (
        <SettingsInfoRow
          idPrefix="account-info-birthday"
          label={translate(birthdateTranslation.label)}
          value={formattedBirthdate}
          description={description}
          badges={badges}
          // A verified age fixes the birthday.
          actions={
            verifiedAge?.isVerified
              ? []
              : [
                  {
                    label: translate(
                      hasOldEnoughBirthday
                        ? birthdateTranslation.changeBirthday
                        : commonTranslationConstants.addAction,
                    ),
                    icon: "icon-regular-pencil-square",
                    onClick: changeBirthday,
                  },
                ]
          }
        />
      )}
      {changeAgeModal}
      {cancelPendingConsentModal}
    </React.Fragment>
  );
};

export default InlineBirthday;
