export enum AppThemesAccess {
  Enabled = "Enabled",
  Eligible = "Eligible",
  Disabled = "Disabled",
}

export type TSettingsUIPolicyBody = {
  accountCountryPickerEnabled: boolean;
  displayTradeQualityFilter: boolean;
  isTradeQualityFilterInSettingsRolledOut: boolean;
  showProfileVisibilitySettings: boolean;
  displaySocialMedia: boolean;
  displayAccountDeletion: boolean;
  display17PlusDescription: boolean;
  display17PlusUnavailableIOSDescription: boolean;
  displayVoiceChatSettings: boolean;
  displayLanguageList: boolean;
  displayPhoneNumber: boolean;
  displayChangeUsername: boolean;
  displayPasswordRow: boolean;
  displayNewVoiceConsentModalCopy: boolean;
  displayReactNotificationsTab: boolean;
  displayBillingTab: boolean;
  displaySubscriptionsTab: boolean;
  displayParentalControlTab: boolean;
  displayAppPermissionsTab: boolean;
  // Manage Recommendations (ANC-113). Absent until Guac serves it, which hides the tab.
  displayManageRecommendationsTab?: boolean;
  // Hides the tab menu and the Back links that lead above the page that was opened (ANC-165).
  // Absent until Guac serves it.
  hideSettingsNavigation?: boolean;
  // Reads settings and options from the generic API. Absent until Guac serves it.
  readGenericSettings?: boolean;
  // Updates settings through the generic API. Absent until Guac serves it.
  writeGenericSettings?: boolean;
  // Hint text instead of lock and pending pills on settings (FAMEX-488). Absent until Guac serves it.
  isSettingsHintTextEnabledForAllSettings?: boolean;
  enableAccountCountrySubdivisionSetting: boolean;
  displayAccountDeactivation: boolean;
  showDataConsentToggle: boolean;
  displayFriendsAndContactsSettings: boolean;
  displayBirthdayPicker: boolean;
  displayAgeVerification: boolean;
  renamePaymentsToSpendingTab: boolean;
  displayAvatarVideoSetting: boolean;
  displayVoiceSettingsForUser: boolean;
  renamePrivacyToPrivacyContentRestrictionsTab: boolean;
  hideDeviceContactSyncSettings: boolean;
  displayAgeGroup: boolean;
  displayVPCAgeVerifiedMetadata: boolean;
  displayFAEAccountInfoEntrypoint: boolean;
  hideFaeButton: boolean;
  displayAgeCheckedBadge: boolean;
  birthdatePickerLowerBoundInclusive: number;
  birthdatePickerUpperBoundInclusive: number;
  enableParentSurveyWidget: boolean;
  enableFoundationModals: boolean;
  enableSetEmailModalV2: boolean;
  enforceAgeVerificationForSocialLinks: boolean;
  disableSocialLinkCreation: boolean;
  hideSocialLinksSection: boolean;
  faeDeeplinkFlowEnabled: boolean;
  idvDeeplinkFlowEnabled: boolean;
  disableAndroidDeeplink: boolean;
  disableAndroidAccountInfoReturnpage: boolean;
  disableAndroidReturnpage: boolean;
  disableIosDeeplink: boolean;
  disableIosAccountInfoReturnpage: boolean;
  disableIosReturnpage: boolean;
  shouldDisplayPartySettingsV2: boolean;
  displayEmailAddress: boolean;
  parentEmailChangesEnabled: boolean;
  notificationSettingsRedesignEnabled: boolean;
  selfServeAccountDeletionEnabled: boolean;
  selfServeDataAccessEnabled: boolean;
  selfServeGroupSelectionEnabled: boolean;
  selfServeParentalPrivacyRequestsEnabled: boolean;
  disableAutoSettingUpdateModal: boolean;
  isAllowedExperiencesEnabled: boolean;
  shouldShowTFRestrictiveCommsCopy: boolean;
  shouldShowRemovedCommsCopy: boolean;
  shouldShowRestrictivePresetChatSetting: boolean;
  shouldShowGenericShareActivityUpdatesCopy: boolean;
  shouldShowContentMaturityLocalAgeRatingBanner: boolean;
  isIarcAgeRatingEnabled: boolean;
  canSeeChatTerminology: boolean;
  appThemesAccess: AppThemesAccess;
  onDeviceParentalControlsEnabled: boolean;
};

export type TSettingsUIRequest = {
  bustCache: boolean;
};

export type TAccountInfoAgeVerificationRequest = {
  bustCache: boolean;
};

export type TFreeCommunicationInfographicPolicyBody = {
  requireExplicitVoiceConsent: boolean;
  showExperimentalDesign: boolean;
  cameraLearnMoreLink: string;
};

export type TDisplayNamesPolicyBody = {
  RealNamesInDisplayNamesEnabled: boolean;
};

export type TPrivateMessagesPolicyBody = {
  hideInboxMessagingElements: boolean;
};

export type TAccountInfoAgeVerificationPolicyBody = {
  faeAvailable: boolean;
  idvAvailable: boolean;
  vpcForFaeAvailable: boolean;
  undoAgeVerificationAvailable: boolean;
  acceptDownageAvailable: boolean;
  requireIDReverification: boolean;
};
