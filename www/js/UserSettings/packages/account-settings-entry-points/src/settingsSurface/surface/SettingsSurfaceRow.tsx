import type { JSX } from "react";
import { useFragment } from "react-relay";
import { BooleanSettingRow } from "../controls/toggle/BooleanSettingRow";
import type { SettingsSurfaceRowFragment$key } from "./__generated__/SettingsSurfaceRowFragment.graphql";
import SettingsSurfaceRowFragmentNode from "./__generated__/SettingsSurfaceRowFragment.graphql";

/**
 * Determines if a given __typename will render something
 */
export const IsTypenameRenderable = (typename: string): boolean => {
  switch (typename) {
    case "BooleanSetting":
      return true;
    default:
      return false;
  }
};

/**
 * Renders one setting with the component for its GraphQL type. To support another type, add an
 * inline fragment to `SettingsSurfaceRowFragment` and a case here.
 */
export const SettingsSurfaceRow = ({
  setting: settingRef,
  userId,
}: {
  setting: SettingsSurfaceRowFragment$key;
  userId: string;
}): JSX.Element | null => {
  const setting = useFragment<SettingsSurfaceRowFragment$key>(
    SettingsSurfaceRowFragmentNode,
    settingRef,
  );

  if (!IsTypenameRenderable(setting.__typename)) {
    return null;
  }

  switch (setting.__typename) {
    case "BooleanSetting":
      return <BooleanSettingRow setting={setting} userId={userId} />;
    case "%other":
    default:
      return (
        <p>
          {/* eslint-disable-next-line react/jsx-no-literals -- developer-facing fallback for a type with no branch */}
          {setting.__typename} is considered renderable, but has no branch in SettingsSurfaceRow.
        </p>
      );
  }
};
