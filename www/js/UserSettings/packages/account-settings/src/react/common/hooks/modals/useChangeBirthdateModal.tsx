import React, { useEffect, useMemo, useRef, useState } from "react";
import { AccessManagementUpsellV2Service } from "Roblox";
import { useTranslation } from "react-utilities";
import { Loading } from "react-style-guide";
import { authenticatedUser } from "header-scripts";
import {
  IModalService,
  useSettingsInfoModal,
  useSettingsModal,
  useSnackbar,
} from "@rbx/user-settings";
import { ParentConsentStatus } from "../../../../types/parentConsentsTypes";
import { useAppDispatch } from "../../../redux/hooks";
import baseApi from "../../../apis/common/baseApi";
import ApiCacheTag from "../../../apis/common/cacheTagEnum";
import { TExtraParameter } from "../../../../types/ampTypes";
import { AmpParameterName, AmpParameterType } from "../../../../enums/ampEnums";
import useBirthdateSelector from "../../../userSettings/hooks/useBirthdateSelector";
import { useGetAccountInfoQuery } from "../../../apis/legacyAccountSettingsApi";
import { useGetVerifiedAgeQuery } from "../../../apis/ageVerificationApi";
import accountInfoTranslationConstants from "../../../userSettings/constants/contentConstants/accountInfoTranslationConstants";
import commonTranslationConstants from "../../../userSettings/constants/contentConstants/commonTranslationConstants";
import { useUpdateBirthdateMutation, useGetBirthdateQuery } from "../../../apis/usersApi";
import birthdayUtils from "../../../userSettings/utils/birthdayUtils";
import { ageDownThreshold } from "../../../userSettings/constants/accountInfo/accountInfoConstants";
import accountInfoEventService from "../../../userSettings/services/eventServices/accountInfoEventService";
import { getAllParentalConsentsCacheTags } from "../../../apis/parentalControlsApi";
import AMPFeaturesConstants from "../../../userSettings/constants/AMPFeaturesConstants";
import waitUtils from "../../../userSettings/utils/waitUtils";
import reloadUtils from "../../../userSettings/utils/reloadUtils";

const useChangeBirthdateModal = (): [React.JSX.Element, IModalService] => {
  const dispatch = useAppDispatch();
  const { snackbarService } = useSnackbar();
  const { translate } = useTranslation();

  const { birthdate: birthdateTranslation } = accountInfoTranslationConstants;
  const { data: accountInfo } = useGetAccountInfoQuery();
  const { data: verifiedAge, refetch: refetchVerifiedAge } = useGetVerifiedAgeQuery();
  const { data: birthdate } = useGetBirthdateQuery();

  const [updateBirthdate] = useUpdateBirthdateMutation();
  const [selectedBirthdate, birthdateSelector, clearSelectedBirthdate, isBirthdayValid] =
    useBirthdateSelector();
  const [ampFeatureCheckData, setAmpFeatureCheckData] = useState<TExtraParameter[]>();
  const [ampRecourseData, setAmpRecourseData] = useState<Record<string, any>>();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSameBirthdate, setIsSameBirthdate] = useState<boolean>(true);
  const changeAgeModalServiceRef = useRef<IModalService | null>(null);
  const ageDownModalServiceRef = useRef<IModalService | null>(null);
  const closeLabel = translate(commonTranslationConstants.modal.closeBtn);
  const [errorModal, errorModalService] = useSettingsInfoModal(
    translate(commonTranslationConstants.modal.error.title),
    translate(commonTranslationConstants.modal.error.body),
    translate(commonTranslationConstants.modal.submitButtonText),
    closeLabel,
  );

  const invalidateCachedData = () => {
    const invalidCacheTags = [
      ApiCacheTag.Birthdate,
      ApiCacheTag.AccountInfo,
      ApiCacheTag.VerifiedAge,
      ApiCacheTag.AccountInfoAgeVerificationPolicy,
    ];
    const invalidateAction = baseApi.util.invalidateTags(invalidCacheTags);
    dispatch(invalidateAction);
  };
  const newAge = useMemo(() => birthdayUtils.calculateAge(selectedBirthdate), [selectedBirthdate]);

  useEffect(() => {
    if (selectedBirthdate) {
      const isSameDate = birthdayUtils.isSelectingTheSameDate(selectedBirthdate, birthdate);
      setIsSameBirthdate(isSameDate);
      const newBirthdate = birthdayUtils.birthdateToIsoString(selectedBirthdate);
      setAmpFeatureCheckData([
        {
          name: AmpParameterName.NewAge,
          type: AmpParameterType.Number,
          value: newAge,
        },
      ]);
      setAmpRecourseData({
        ...ampRecourseData,
        newBirthdate,
      });
    }
  }, [birthdate, selectedBirthdate]);

  const changeBirthdayHandler = async () => {
    // AMP v2 renders its own dialog with a focus lock, so close the settings dialogs first.
    // Closing as an action keeps the dismiss handlers (which log a cancel) from running.
    ageDownModalServiceRef.current?.close(true);
    changeAgeModalServiceRef.current?.close(true);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const access = await AccessManagementUpsellV2Service.startAccessManagementUpsell({
      featureName: AMPFeaturesConstants.ageCorrectionAmpFeature,
      ampFeatureCheckData,
      isAsyncCall: true,
      usePrologue: true,
      ampRecourseData,
      namespace: AMPFeaturesConstants.Namespaces.AgeCorrection,
    }).finally(() => invalidateCachedData());

    if (!access) {
      clearSelectedBirthdate();
      setIsLoading(false);
      const invalidateAction = baseApi.util.invalidateTags(
        getAllParentalConsentsCacheTags(authenticatedUser.id!, ParentConsentStatus.Pending),
      );
      dispatch(invalidateAction);
    } else {
      // wait for 1 second to make sure the data is updated
      await waitUtils(1);
      const verifiedAgeResult = await refetchVerifiedAge().unwrap();
      if (!verifiedAgeResult?.isVerified) {
        await updateBirthdate(selectedBirthdate).unwrap();
        snackbarService.success(translate(commonTranslationConstants.successDialogMessage));
      }
    }
  };
  const confirmAgeDown = async () => {
    try {
      await changeBirthdayHandler();
      reloadUtils.reloadPage();
    } catch (e) {
      errorModalService.open();
      setIsLoading(false);
      accountInfoEventService.birthdayUpdateModalError(
        verifiedAge?.isVerified ?? false,
        accountInfo?.UserAbove13 ?? false,
      );
    }
  };
  const submitBirthdate = async () => {
    setIsLoading(true);
    accountInfoEventService.birthdayUpdateModalContinue(
      verifiedAge?.isVerified ?? false,
      accountInfo?.UserAbove13 ?? false,
    );
    if (newAge < ageDownThreshold && accountInfo?.UserAbove13) {
      ageDownModalServiceRef.current?.open();
    } else {
      try {
        await changeBirthdayHandler();
        setIsLoading(false);
      } catch (e) {
        errorModalService.open();
        setIsLoading(false);
      }
    }
  };
  const [ageDownModal, ageDownModalService] = useSettingsModal({
    translatedTitle: translate(birthdateTranslation.warnings.ageDownInModal.title),
    translatedBody: (
      <span
        dangerouslySetInnerHTML={{
          __html: translate(birthdateTranslation.warnings.ageDownInModal.body, {
            lineBreak: "<br><br>",
          }),
        }}
      />
    ),
    translatedActionButtonText: translate(commonTranslationConstants.continue),
    translatedSecondaryButtonText: translate(commonTranslationConstants.cancel),
    translatedCloseLabel: closeLabel,
    shouldCloseModalOnActionButton: false,
    onAction: () => {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      confirmAgeDown();
    },
    // Cancel and the close button both land here; the birthday dialog stays open underneath.
    onDismiss: () => {
      setIsLoading(false);
    },
    size: "Small",
  });
  const body = (
    <div>
      {isLoading ? <Loading /> : null}
      {birthdateSelector}
    </div>
  );
  const [changeAgeModal, changeAgeModalService] = useSettingsModal({
    translatedTitle: translate(birthdateTranslation.birthdayChangeTitle),
    translatedBody: body,
    translatedActionButtonText: translate(commonTranslationConstants.saveAction),
    translatedCloseLabel: closeLabel,
    shouldCloseModalOnActionButton: false,
    onAction: () => {
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      submitBirthdate();
    },
    onDismiss: () => {
      clearSelectedBirthdate();
      accountInfoEventService.birthdayUpdateModalCancel(
        verifiedAge?.isVerified ?? false,
        accountInfo?.UserAbove13 ?? false,
      );
      setIsLoading(false);
    },
    size: "Medium",
    disableActionButton: !selectedBirthdate || !isBirthdayValid || isSameBirthdate,
  });
  changeAgeModalServiceRef.current = changeAgeModalService;
  ageDownModalServiceRef.current = ageDownModalService;

  return [
    <React.Fragment>
      {errorModal}
      {changeAgeModal}
      {ageDownModal}
    </React.Fragment>,
    changeAgeModalService,
  ];
};

export default useChangeBirthdateModal;
