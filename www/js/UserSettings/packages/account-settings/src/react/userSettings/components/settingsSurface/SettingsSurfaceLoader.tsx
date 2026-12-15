import { Suspense, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { Loading } from "react-style-guide";
import {
  SettingsSurfaceError,
  type SettingsSurfaceKey,
} from "@rbx/account-settings-entry-points/settingsSurface";
import SettingsSurfacePage, { type TSettingsSurfacePageOptions } from "./SettingsSurfacePage";
import { fireSettingsSurfaceIssueCounter } from "./settingsSurfaceCounters";

/**
 * Loads the page for a user and surface, with the loading, error and retry states around it.
 * Any account settings tab that shows a settings surface uses it with its own key: a new tab needs
 * only a container that passes its `surfaceKey`, not a page of its own.
 *
 * `userId` is the viewer on their own tab, or a linked child on the parent dashboard. Its strings
 * use the legacy `useTranslation`, so render it inside the account settings `TranslationProvider`.
 */
const SettingsSurfaceLoader = ({
  surfaceKey,
  userId,
  ...options
}: TSettingsSurfacePageOptions & {
  /** The surface to show, e.g. `manageRecommendationsSurfaceKey` on the Manage Recommendations tab. */
  surfaceKey: SettingsSurfaceKey;
  userId: string;
}): React.JSX.Element => {
  const [fetchKey, setFetchKey] = useState(0);
  const retry = () => setFetchKey(key => key + 1);

  return (
    // Catches a failed SettingsSurfaceQuery (thrown by `useLazyLoadQuery`). A retry bumps fetchKey,
    // which clears the boundary's error (resetKeys), remounts the page so it reports again (key)
    // and refetches. Another surface or user clears it too, so a host can reuse the loader.
    <ErrorBoundary
      resetKeys={[fetchKey, surfaceKey, userId]}
      onError={error => fireSettingsSurfaceIssueCounter(surfaceKey, "LoadFailed", error.name)}
      fallback={
        <SettingsSurfaceError
          className="settings-container-v2 padding-bottom-large"
          onRetry={retry}
        />
      }
    >
      {/* The app's usual page spinner, like the other account settings pages. */}
      <Suspense key={fetchKey} fallback={<Loading />}>
        <SettingsSurfacePage
          surfaceKey={surfaceKey}
          userId={userId}
          fetchKey={fetchKey}
          onRetry={retry}
          {...options}
        />
      </Suspense>
    </ErrorBoundary>
  );
};

export default SettingsSurfaceLoader;
