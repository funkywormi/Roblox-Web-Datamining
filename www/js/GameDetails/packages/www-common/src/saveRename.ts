export const SAVE_RENAME_LAYER_NAME = "Website.Navigation";

export const isSaveRenameEnabled = (layerValues: Record<string, unknown> | undefined): boolean =>
  layerValues?.IsSaveRenameEnabled === true;
