import type { JSX, ReactNode } from "react";
import { Link } from "@rbx/foundation-ui";

export type FormattedTextValue = {
  /** Server-translated text with placeholders left in, e.g. "… {linkStart}Learn more{linkEnd}". */
  readonly text: string;
  /** Links that wrap the words between an `opening` and a `closing` placeholder. */
  readonly links: readonly {
    readonly opening: string;
    readonly closing: string;
    readonly url: string;
  }[];
};

// Splitting on a capture group puts the placeholder names at the odd indexes.
const placeholderPattern = /\{([^{}\s]+)\}/;
const lineBreakPlaceholder = "lineBreak";

/**
 * Renders a server-translated `FormattedText`. The words between a link's opening and closing
 * placeholders become an https link in the current browsing context. A `{lineBreak}` placeholder
 * becomes a line break. Other placeholders are removed, and a link whose closing placeholder never
 * comes leaves its words as plain text.
 *
 * With `linksAsText`, a link's words render as plain text, for copy inside an interactive element
 * such as an option card's button: a link can't be nested in a button.
 */
export const FormattedText = ({
  text: { text, links },
  linksAsText = false,
}: {
  text: FormattedTextValue;
  linksAsText?: boolean;
}): JSX.Element => {
  const nodes: ReactNode[] = [];
  let openLink: FormattedTextValue["links"][number] | undefined;
  let linkWords = "";

  text.split(placeholderPattern).forEach((part, index) => {
    if (index % 2 === 0) {
      if (openLink) linkWords += part;
      else nodes.push(part);
    } else if (!openLink && part === lineBreakPlaceholder) {
      // eslint-disable-next-line react/no-array-index-key -- the parts of a served text don't reorder
      nodes.push(<br key={`line-break-${index}`} />);
    } else if (!openLink) {
      openLink = links.find(link => link.opening === part && link.url.startsWith("https://"));
      linkWords = "";
    } else if (part === openLink.closing && linksAsText) {
      nodes.push(linkWords);
      openLink = undefined;
    } else if (part === openLink.closing) {
      nodes.push(
        <Link
          // eslint-disable-next-line react/no-array-index-key -- the parts of a served text don't reorder
          key={index}
          href={openLink.url}
          rel="noreferrer"
          variant="Inline"
          color="Standard"
          underline="always"
        >
          {linkWords}
        </Link>,
      );
      openLink = undefined;
    }
  });
  if (openLink) nodes.push(linkWords);

  return <span>{nodes}</span>;
};
