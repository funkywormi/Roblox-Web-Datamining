import { useState } from "react";
import { urlQueryConstants } from "@rbx/authentication-common/constants/urlConstants";
import { AccountSwitcherAvatar } from "./AccountSwitcherAvatar";
import "../css/accountSwitcher.css";

export type AccountSelectionProps = {
  userId: number;
  displayName?: string;
  username?: string;
  onAccountSelection: (userId: number) => void;
  showIcon: boolean;
};

export default function AccountSelection({
  userId,
  displayName,
  username,
  onAccountSelection,
  showIcon,
}: AccountSelectionProps) {
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleAccountSelection = () => {
    if (!showIcon && !isSubmitting) {
      setIsSubmitting(true);
      try {
        onAccountSelection(userId);
      } catch {
        setIsSubmitting(false);
      }
    }
  };
  return (
    <div
      className={showIcon ? "active-account" : "account-selection"}
      role="button"
      tabIndex={0}
      onClick={handleAccountSelection}
      onKeyDown={handleAccountSelection}
    >
      <div className="account-selection-thumbnail">
        <AccountSwitcherAvatar userId={userId} containerClass="avatar-card-image" />
      </div>
      <div className="account-selection-name-container">
        <p className="account-selection-displayname">{displayName || username}</p>
        <p className="account-selection-username">
          {username ? urlQueryConstants.atSign + username : ""}
        </p>
      </div>

      {showIcon && <div className="accept-icon-image" />}
      {isSubmitting && <div className="spinner spinner-sm spinner-no-margin spinner-block" />}
    </div>
  );
}
