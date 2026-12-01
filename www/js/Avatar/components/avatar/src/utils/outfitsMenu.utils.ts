import avatarConstants from "../constants/avatarConstants";
import { getAvatarApiErrors } from "./avatarEditingError.utils";

/** Whether a failed outfit request carries the given API error code, on either transport. */
export function hasOutfitErrorCode(error: unknown, code: number): boolean {
  // The API can return the code as a number or a string.
  return getAvatarApiErrors(error)?.some(item => String(item.code) === String(code)) ?? false;
}

function hasInvalidOutfitName(error: unknown, isRenameOutfit: boolean): boolean {
  const { outfitErrorCodes } = avatarConstants.outfits;
  return hasOutfitErrorCode(
    error,
    isRenameOutfit
      ? outfitErrorCodes.renameOutfitInvalidOutfitName
      : outfitErrorCodes.createOutfitInvalidOutfitName,
  );
}

export default hasInvalidOutfitName;
