import { useEffect, useMemo } from "react";
import { useTranslation } from "react-utilities";
import { QueryStatus } from "@reduxjs/toolkit/dist/query";
import { useSnackbar } from "@rbx/user-settings";
import {
  SettingsList,
  SettingsToggleRow,
} from "@rbx/account-settings-entry-points/settingsComponents";
import {
  useGetUserLocalizationLocusQuery,
  useSetShowRobloxTranslationsMutation,
} from "../../../apis/localeApi";
import commonTranslationConstants from "../../constants/contentConstants/commonTranslationConstants";

import { translationsMoreInfo } from "../../constants/urlConstants";

export const ShowRobloxTranslationsSetting = (): JSX.Element => {
  const { translate } = useTranslation();
  const { snackbarService } = useSnackbar();
  const { data: userLocalizationLocus, status: getUserLocalizationLocusStatus } =
    useGetUserLocalizationLocusQuery();
  const [localeApiSetShowRobloxTranslations, { isLoading: isSaving }] =
    useSetShowRobloxTranslationsMutation();
  useEffect(() => {
    if (getUserLocalizationLocusStatus === QueryStatus.rejected) {
      snackbarService.warning(translate(commonTranslationConstants.unknownError));
    }
  }, [getUserLocalizationLocusStatus, snackbarService, translate]);

  const isShowRobloxTranslationsOn = useMemo(() => {
    return userLocalizationLocus?.showRobloxTranslations ?? false;
  }, [userLocalizationLocus]);

  const updateShowRobloxTranslations = async (updatedSetting: boolean) => {
    // Ignore a switch while a save is in flight, rather than disable the toggle and lose focus.
    if (!isSaving && isShowRobloxTranslationsOn !== updatedSetting) {
      try {
        await localeApiSetShowRobloxTranslations({
          showRobloxTranslations: updatedSetting,
        }).unwrap();
        snackbarService.success(translate(commonTranslationConstants.successDialogMessage));
      } catch (error) {
        snackbarService.warning(translate(commonTranslationConstants.unknownError));
      }
    }
  };

  const description = (
    <span
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{
        __html: translate("Description.TranslationDisclaimer", {
          linkStart: `<a class="text-link" target="_blank" rel="noreferrer" href="${translationsMoreInfo}">`,
          linkEnd: "</a>",
        }),
      }}
    />
  );

  return (
    // Spaced from the next section, as in the design.
    <div className="margin-bottom-small">
      <SettingsList>
        <SettingsToggleRow
          idPrefix="experience-translations-toggle"
          label={translate("Title.EnableExperienceTranslations")}
          description={description}
          isChecked={isShowRobloxTranslationsOn}
          onCheckedChange={async isChecked => {
            await updateShowRobloxTranslations(isChecked);
          }}
        />
      </SettingsList>
    </div>
  );
};

export default ShowRobloxTranslationsSetting;
