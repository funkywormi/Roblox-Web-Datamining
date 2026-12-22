import environmentUrls from "@rbx/environment-urls";

const { domain } = environmentUrls;

const url = {
  gamePassDetailsPage: (gamePassId: string): string => `https://${domain}/game-pass/${gamePassId}`,
};

// `as const`, so CI's typed translations accept each key: it checks them against the namespace.
const translationKeys = {
  gamePass: {
    LabelBuy: "Label.Buy",
    LabelOwned: "Label.Owned",
    LabelNoPasses: "Label.NoPasses",
    HeadingPassesForThisGame: "Heading.PassesForThisGame",
  },
  commonMessages: {
    ResponseUnexpectedError: "Response.UnexpectedError",
  },
} as const;

export default {
  url,
  translationKeys,
};
