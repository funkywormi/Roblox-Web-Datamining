import { useTranslation } from "@rbx/core-scripts/react";
import { useEffect, useRef } from "react";

import BenefitDetailDialog from "./BenefitDetailDialog";
import { Event } from "../utils/eventsCounter";
import { publishMetric } from "../utils/publishMetric";

import type { FC } from "react";

export type PlusDaysRestartDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** Asks a user who just claimed the Plus Days easter egg to restart an app that can't show the unlocked event yet. */
const PlusDaysRestartDialog: FC<PlusDaysRestartDialogProps> = ({ open, onOpenChange }) => {
  const { translate } = useTranslation();

  const hasFiredImpression = useRef(false);
  useEffect(() => {
    if (!open || hasFiredImpression.current) {
      return;
    }
    hasFiredImpression.current = true;
    publishMetric(Event.PLUS_DAYS_RESTART_PROMPT_SHOWN);
  }, [open]);

  return (
    <BenefitDetailDialog
      body={translate(
        "Description.PlusDaysRestartBody",
        undefined,
        "Close and reopen Roblox to see Plus Days. If you still don't see it, update the app.",
      )}
      open={open}
      title={translate("Description.PlusDaysRestartTitle", undefined, "Restart Roblox")}
      onOpenChange={onOpenChange}
    />
  );
};

export default PlusDaysRestartDialog;
