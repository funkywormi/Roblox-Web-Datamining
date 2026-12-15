import React from "react";
import classNames from "classnames";
import { Icon } from "@rbx/foundation-ui";

export const PreviewList = ({ children }: { children: React.ReactNode }): React.JSX.Element => (
  <div role="list" className="flex flex-col clip radius-large stroke-standard stroke-default">
    {children}
  </div>
);

export const PreviewListRow = ({
  leading,
  title,
  titleAccessory,
  metadata,
  description,
  href,
  onClick,
  hasDivider = false,
}: {
  leading: React.ReactNode;
  title: string;
  titleAccessory?: React.ReactNode;
  metadata?: string;
  description?: string;
  href?: string;
  onClick?: () => void;
  hasDivider?: boolean;
}): React.JSX.Element => {
  const content = (
    <React.Fragment>
      <span className="flex shrink-0">{leading}</span>
      <span className="flex fill flex-col min-width-0">
        <span className="flex items-center gap-xsmall text-title-medium content-emphasis">
          {title}
          {titleAccessory}
        </span>
        {metadata && (
          <span className="text-body-small content-default text-truncate-end text-no-wrap">
            {metadata}
          </span>
        )}
        {description && <span className="text-body-small content-default">{description}</span>}
      </span>
      <Icon
        name="icon-regular-chevron-large-right"
        size="Medium"
        className="rtl:[transform:scaleX(-1)]"
      />
    </React.Fragment>
  );

  const className =
    "flex width-full items-center gap-medium padding-x-xlarge padding-y-large text-align-x-start content-emphasis no-underline hover:no-underline";

  return (
    <div role="listitem" className="relative">
      {hasDivider && (
        <span
          aria-hidden
          className="absolute top-[0px] right-[0px] left-[calc(var(--padding-xlarge)+var(--size-1000)+var(--gap-medium))] height-[var(--stroke-standard)] bg-[var(--color-stroke-default)]"
        />
      )}
      {href ? (
        <a href={href} className={className}>
          {content}
        </a>
      ) : (
        <button
          type="button"
          onClick={onClick}
          className={classNames(className, "bg-none stroke-none cursor-pointer")}
        >
          {content}
        </button>
      )}
    </div>
  );
};

export default PreviewListRow;
