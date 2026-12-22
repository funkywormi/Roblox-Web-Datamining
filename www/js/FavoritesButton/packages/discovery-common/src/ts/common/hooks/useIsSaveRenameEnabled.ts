import { isSaveRenameEnabled, SAVE_RENAME_LAYER_NAME } from "@rbx/www-common/save-rename";
import useExperimentValues from "./useExperimentValues";

const defaultValues = { IsSaveRenameEnabled: false };

const useIsSaveRenameEnabled = (enabled = true): boolean => {
  const { ixpData } = useExperimentValues(SAVE_RENAME_LAYER_NAME, defaultValues, { enabled });
  return enabled && isSaveRenameEnabled(ixpData);
};

export default useIsSaveRenameEnabled;
