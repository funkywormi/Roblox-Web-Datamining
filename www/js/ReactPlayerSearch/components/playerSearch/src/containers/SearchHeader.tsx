import type { KeyboardEvent, ReactNode } from "react";
import { TextInput } from "@rbx/foundation-ui";

type SearchHeaderProps = {
  heading: ReactNode;
  /** Rendered at the end of the heading row, e.g. the results header menu. */
  headingAction?: ReactNode;
  value: string;
  placeholder: string;
  isDisabled?: boolean;
  /** Angular's `ng-hide="pageData.inApp"`: the app supplies its own search bar. */
  showInput?: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

const SearchHeader = ({
  heading,
  headingAction,
  value,
  placeholder,
  isDisabled = false,
  showInput = true,
  onChange,
  onSubmit,
}: SearchHeaderProps): React.JSX.Element => {
  const onKeyUp = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      onSubmit();
    }
  };

  return (
    <div className="flex flex-col gap-medium">
      <div className="flex items-center justify-between gap-small">
        <h1 className="text-title-large content-emphasis">{heading}</h1>
        {headingAction}
      </div>
      {showInput ? (
        <div className="width-full">
          <TextInput
            aria-label={placeholder}
            className="width-full"
            isDisabled={isDisabled}
            leadingIconName="icon-regular-magnifying-glass"
            onChange={event => {
              onChange(event.currentTarget.value);
            }}
            onKeyUp={onKeyUp}
            placeholder={placeholder}
            size="Large"
            value={value}
          />
        </div>
      ) : null}
    </div>
  );
};

export default SearchHeader;
