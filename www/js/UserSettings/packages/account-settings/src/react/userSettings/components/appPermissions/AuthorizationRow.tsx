import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-utilities";
import { Thumbnail2d, ThumbnailAssetsSize, ThumbnailTypes } from "roblox-thumbnails";
import {
  Avatar,
  Button,
  Chip,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@rbx/foundation-ui";
import { useSnackbar } from "@rbx/user-settings";
import appPermissionsConstants, { OIDCScopeTypes } from "../../constants/appPermissionsConstants";
import appPermissionsTranslationConstants from "../../constants/contentConstants/appPermissionsTranslationConstants";
import useSettingsModal from "../../../common/hooks/modals/useSettingsModal";
import commonTranslationConstants from "../../constants/contentConstants/commonTranslationConstants";
import { useDeleteAuthorizationMutation } from "../../../apis/oauthApi";
import useOAuthAbuseReportModal from "../../../common/hooks/modals/useOAuthAbuseReportModal";
import { TAuthorization, TScopesResponse } from "../../../../types/appPermissionsTypes";

export const AuthorizationRow = ({
  authorization,
  scopesConfiguration,
}: {
  authorization: TAuthorization;
  scopesConfiguration?: TScopesResponse;
}): JSX.Element => {
  const { translate, intl } = useTranslation();
  const { snackbarService } = useSnackbar();
  const [deleteAuthorizationMutation] = useDeleteAuthorizationMutation();
  const [isPermissionsDialogOpen, setIsPermissionsDialogOpen] = useState(false);
  const permissionsChipRef = useRef<HTMLButtonElement>(null);
  const wasPermissionsDialogOpenRef = useRef(false);

  useEffect(() => {
    if (wasPermissionsDialogOpenRef.current && !isPermissionsDialogOpen) {
      permissionsChipRef.current?.focus();
    }
    wasPermissionsDialogOpenRef.current = isPermissionsDialogOpen;
  }, [isPermissionsDialogOpen]);

  const getScopeDescription = (scopeType: string): string => {
    const scopeConfig = scopesConfiguration?.scopeTypes.find(
      scopeTypeConfig => scopeTypeConfig.name === scopeType,
    );
    const scopeTranslationKey =
      scopeType in appPermissionsConstants.oidcScopeTranslationKeys
        ? appPermissionsConstants.oidcScopeTranslationKeys[scopeType as OIDCScopeTypes]
        : scopeConfig?.translationKey;

    return scopeTranslationKey ? translate(scopeTranslationKey) : scopeType;
  };

  const deleteAuthorization = async () => {
    try {
      await deleteAuthorizationMutation(authorization.authorizationId).unwrap();
      snackbarService.success(
        translate(appPermissionsTranslationConstants.deleteModal.successMessage, {
          appName: authorization.application.name,
        }),
      );
    } catch {
      snackbarService.warning(
        translate(appPermissionsTranslationConstants.deleteModal.errorMessage),
      );
    }
  };

  const [removeAuthorizationModal, removeAuthorizationModalService] = useSettingsModal({
    titleResourceId: appPermissionsTranslationConstants.deleteModal.title,
    translatedBody: translate(appPermissionsTranslationConstants.deleteModal.body, {
      appName: authorization.application.name,
    }),
    actionButtonTextResourceId: appPermissionsTranslationConstants.removeLabel,
    neutralButtonTextResourceId: commonTranslationConstants.cancel,
    size: "sm",
    onAction: deleteAuthorization,
  });

  const [reportAuthorizationModal, reportAuthorizationModalService] =
    useOAuthAbuseReportModal(authorization);

  const authorizedOnDate = intl
    .getDateTimeFormatter()
    .getCustomDateTime(authorization.lastConsentedUtc ?? authorization.createdUtc, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <React.Fragment>
      {removeAuthorizationModal}
      {reportAuthorizationModal}
      <Dialog
        open={isPermissionsDialogOpen}
        onOpenChange={setIsPermissionsDialogOpen}
        size="Small"
        isModal
        hasCloseAffordance
        closeLabel={translate(commonTranslationConstants.modal.closeBtn)}
      >
        <DialogContent>
          <DialogBody className="flex flex-col gap-medium">
            <div className="flex items-center gap-small [padding-inline-end:var(--size-800)]">
              {authorization.application.imageAssetId != null &&
              authorization.application.imageAssetId > 0 ? (
                <div className="size-1000 radius-circle bg-shift-200 flex items-center justify-center clip shrink-0">
                  <Thumbnail2d
                    altName={authorization.application.name}
                    containerClass="size-full radius-circle clip bg-shift-200"
                    imgClassName="size-full"
                    size={ThumbnailAssetsSize.size150}
                    targetId={authorization.application.imageAssetId}
                    type={ThumbnailTypes.assetThumbnail}
                  />
                </div>
              ) : (
                <Avatar
                  initials={(authorization.application.name.trim()[0] ?? "?").toUpperCase()}
                  size="Medium"
                />
              )}
              <DialogTitle className="text-heading-small content-emphasis min-width-0 [overflow-wrap:anywhere]">
                {authorization.application.name}
              </DialogTitle>
            </div>
            <div className="flex flex-col gap-small text-body-medium content-default">
              <p className="margin-none">
                {translate(appPermissionsTranslationConstants.appHasAccessToLabel)}
              </p>
              <ul className="margin-none [padding-inline-start:var(--padding-large)] [&>li]:[list-style-type:disc] [&>li+li]:padding-top-xsmall">
                {authorization.scopes.map(scope => (
                  <li key={scope.scopeType}>{getScopeDescription(scope.scopeType)}</li>
                ))}
              </ul>
            </div>
          </DialogBody>
          <DialogFooter className="width-full flex flex-col gap-small">
            <Button
              variant="Standard"
              size="Medium"
              className="width-full"
              onClick={() => setIsPermissionsDialogOpen(false)}
            >
              {translate(commonTranslationConstants.modal.closeBtn)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <li className="flex flex-col gap-medium padding-large medium:flex-row medium:items-center medium:justify-between">
        <div className="flex flex-col gap-xsmall min-width-0">
          <div className="flex items-center gap-small min-width-0">
            <span className="text-title-medium content-emphasis text-truncate-end">
              {authorization.application.name}
            </span>
            <Chip
              ref={permissionsChipRef}
              as="button"
              className="shrink-0"
              isChecked={false}
              isDisabled={authorization.scopes.length === 0}
              onCheckedChange={() => setIsPermissionsDialogOpen(true)}
              size="Small"
              variant="Standard"
              aria-haspopup="dialog"
              text={translate(appPermissionsTranslationConstants.permissionsCountLabel, {
                permissionCount: authorization.scopes.length,
              })}
            />
          </div>
          <span className="text-body-medium content-default text-truncate-end">
            {authorization.application.summary ||
              translate(appPermissionsTranslationConstants.noDescriptionLabel)}
          </span>
          <span className="text-caption-medium content-muted">
            {translate(appPermissionsTranslationConstants.authorizedOn, {
              date: authorizedOnDate,
            })}
          </span>
        </div>
        <div className="flex gap-small shrink-0">
          <Button
            size="Small"
            variant="Standard"
            onClick={() => removeAuthorizationModalService.open()}
          >
            {translate(appPermissionsTranslationConstants.removeLabel)}
          </Button>
          <Button
            size="Small"
            variant="Standard"
            onClick={() => reportAuthorizationModalService.open()}
          >
            {translate(appPermissionsTranslationConstants.reportLabel)}
          </Button>
        </div>
      </li>
    </React.Fragment>
  );
};

export default AuthorizationRow;
