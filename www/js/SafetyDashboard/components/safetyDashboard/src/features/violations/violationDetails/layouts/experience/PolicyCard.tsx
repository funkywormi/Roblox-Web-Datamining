import { Dialog, DialogBody, DialogContent, DialogTitle, Link } from "@rbx/foundation-ui";
import { useTranslation } from "@rbx/core-scripts/react";
import type { PolicyEducationContent } from "@rbx/not-approved-page-ui";
import { splitByNewlines } from "../../../../../shared/utils/splitByNewlines";
import { getCommunityStandardsUrl } from "../../../../../shared/url";

const BULLET = "•";

interface Props {
  open: boolean;
  onClose: () => void;
  /** The policy's name as the violation shows it, e.g. "Violent Content and Gore". */
  policyName?: string;
  education?: Pick<PolicyEducationContent, "ruleDescription" | "ruleDescriptionBullets">;
  /** The policy's section on the Community Standards page. */
  communityStandardsSection?: string;
}

/**
 * Explains one policy a violation broke: the policy's name, its asset policy education, and a
 * link to the policy's section of the Community Standards.
 */
const PolicyCard = ({ open, onClose, policyName, education, communityStandardsSection }: Props) => {
  const { translate } = useTranslation();

  if (!policyName || !education) {
    return null;
  }

  const descriptionLines = education.ruleDescription
    ? splitByNewlines(translate(education.ruleDescription))
    : [];
  const bulletLines = education.ruleDescriptionBullets
    ? splitByNewlines(translate(education.ruleDescriptionBullets))
    : [];

  return (
    <Dialog
      open={open}
      onOpenChange={isOpen => {
        if (!isOpen) onClose();
      }}
      isModal
      size="Small"
      hasCloseAffordance
      closeLabel={translate("Action.Close")}
    >
      <DialogContent>
        <DialogBody className="flex flex-col gap-large">
          <DialogTitle className="text-heading-small content-emphasis margin-none">
            {policyName}
          </DialogTitle>

          <div>
            {descriptionLines.map(line => (
              <p key={line} className="text-body-medium content-default margin-none">
                {line}
              </p>
            ))}

            {bulletLines.length > 0 && (
              <ul className="padding-left-small margin-none">
                {bulletLines.map(line => (
                  <li key={line} className="flex flex-row gap-small">
                    <span className="text-body-medium content-default">{BULLET}</span>
                    <span className="text-body-medium content-default">{line}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href={getCommunityStandardsUrl(communityStandardsSection)}
            target="_blank"
            rel="noreferrer"
            isExternal={false}
            color="Emphasis"
            underline="always"
            className="text-body-medium"
          >
            {translate("ViewStandard.RuleExpl.Asset")}
          </Link>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
};

export default PolicyCard;
