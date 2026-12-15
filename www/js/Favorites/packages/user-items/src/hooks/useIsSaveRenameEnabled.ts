import { useEffect, useState } from "react";
import ExperimentationService from "@rbx/experimentation";
import { isSaveRenameEnabled, SAVE_RENAME_LAYER_NAME } from "@rbx/www-common/save-rename";

export const SAVE_RENAME_TIMEOUT_MS = 2000;

export const getIsSaveRenameEnabled = (): Promise<boolean> =>
  Promise.resolve()
    .then(() => ExperimentationService.getAllValuesForLayer(SAVE_RENAME_LAYER_NAME))
    .then(isSaveRenameEnabled)
    .catch(() => false);

const useIsSaveRenameEnabled = (): boolean | undefined => {
  const [isEnabled, setIsEnabled] = useState<boolean>();

  useEffect(() => {
    let isSettled = false;
    const settle = (value: boolean) => {
      if (!isSettled) {
        isSettled = true;
        setIsEnabled(value);
      }
    };
    const timer = setTimeout(() => {
      settle(false);
    }, SAVE_RENAME_TIMEOUT_MS);
    getIsSaveRenameEnabled()
      .then(value => {
        clearTimeout(timer);
        settle(value);
      })
      .catch(() => undefined);
    return () => {
      isSettled = true;
      clearTimeout(timer);
    };
  }, []);

  return isEnabled;
};

export default useIsSaveRenameEnabled;
