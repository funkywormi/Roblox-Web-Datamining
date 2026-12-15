import type React from "react";
import type { WithTranslationsProps } from "@rbx/core-scripts/legacy/react-utilities";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@rbx/foundation-ui";
import { logoutMessage } from "@rbx/authentication-common/constants/commonConstants";

export type vpcLogoutDialogProps = {
  open: boolean;
  onLogout: () => void;
  isLoggingOut: boolean;
  translate: WithTranslationsProps["translate"];
};

const VPCLogoutDialog = ({
  open,
  onLogout,
  isLoggingOut,
  translate,
}: vpcLogoutDialogProps): React.JSX.Element => (
  <Dialog open={open} isModal size="Small" type="Default" hasCloseAffordance={false}>
    <DialogContent>
      <DialogBody className="flex flex-col gap-xsmall">
        <DialogTitle className="text-heading-small content-emphasis">
          {translate(logoutMessage.title)}
        </DialogTitle>
        <p className="text-body-medium content-default">{translate(logoutMessage.body)}</p>
      </DialogBody>
      <DialogFooter className="flex flex-col padding-top-medium">
        <Button
          variant="Emphasis"
          size="Medium"
          isLoading={isLoggingOut}
          isDisabled={isLoggingOut}
          onClick={onLogout}
        >
          {translate(logoutMessage.actionBtnText)}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export default VPCLogoutDialog;
