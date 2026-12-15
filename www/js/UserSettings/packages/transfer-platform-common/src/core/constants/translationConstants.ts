import { RobuxTransferApprovalMode } from "@rbx/user-settings";

const translationConstants = {
  transfersHeading: "Label.Transfers",
  robuxTransactions: "Label.RobuxTransactions",
  dailyLimit: "Label.DailyLimit",
  monthlyLimit: "Label.MonthlyLimit",
  standardLimitBadge: "Label.StandardLimitBadge",
  higherLimitBadge: "Label.HigherLimitBadge",
  enableHigherLimitsLabel: "Action.Label.EnableHigherLimits",
  enableHigherLimitsDescription: "Description.EnableHigherLimits",
  higherLimitsIneligibleModeration: "Description.HigherLimitsIneligible.Moderation",
  higherLimitsIneligibleRefundOrChargeback: "Description.HigherLimitsIneligible.RefundOrChargeback",
  higherLimitsIneligiblePurchaseHistory: "Description.HigherLimitsIneligible.PurchaseHistory",
  askParentForHigherLimitsLabel: "Action.Label.AskParentForHigherTransferLimits",
  askParentForHigherLimitsDescription: "Description.AskParentForHigherTransferLimits",
  waitingForParentLabel: "Label.WaitingForParentToChangeTransferLimits",
  waitingForParentDescription: "Description.WaitingForParentToChangeTransferLimits",
  pendingBadge: "Label.Pending",
  cancelRequest: "Header.CancelRequest",
  transferApprovalsHeading: "Heading.TransferApprovals",
  transferApprovalsChildDescription: "Description.ChildSide.RobuxTransferApprovals",
  transactionHistory: "Label.TransactionHistory",
  loadingError: "Message.Error.Default",
  childControlTransferApprovals: {
    [RobuxTransferApprovalMode.AlwaysAsk]: {
      title: "Label.ApprovalNeededForEveryone",
      cardDescription: "Description.ParentApprovesEachTransfer",
    },
    [RobuxTransferApprovalMode.TrustedFriendsAutoApproved]: {
      title: "Label.NoApprovalNeededForTrustedFriends",
      cardDescription: "Label.ParentAllowedTrustedFriendsTransfers",
    },
  },
};

export default translationConstants;
