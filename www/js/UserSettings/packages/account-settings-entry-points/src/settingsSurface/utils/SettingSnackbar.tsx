import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type JSX,
  type ReactNode,
} from "react";
import { Snackbar } from "@rbx/foundation-ui";

/** Shows a short message after a setting is saved, or fails to save. */
export type TSettingSnackbar = {
  success: (title: string) => void;
  warning: (title: string) => void;
};

/**
 * Lets a host show the settings surface's messages in its own snackbar, so that a page has only
 * one. With no provider, `SettingSnackbarProvider` shows them itself.
 */
export const SettingSnackbarContext = createContext<TSettingSnackbar | null>(null);

const noopSnackbar: TSettingSnackbar = {
  success: () => undefined,
  warning: () => undefined,
};

/** Returns a no-op snackbar outside a provider, so that rows render without one. */
export const useSettingSnackbar = (): TSettingSnackbar =>
  useContext(SettingSnackbarContext) ?? noopSnackbar;

type TMessage = { id: number; title: string; isSuccess: boolean };

/**
 * Gives its children a snackbar. Uses the host's `SettingSnackbarContext` when there is one;
 * otherwise renders a foundation-ui `Snackbar` itself.
 */
export const SettingSnackbarProvider = ({
  children,
  closeLabel,
}: {
  children: ReactNode;
  closeLabel: string;
}): JSX.Element => {
  const hostSnackbar = useContext(SettingSnackbarContext);
  const [message, setMessage] = useState<TMessage | null>(null);
  const idRef = useRef(0);

  const ownSnackbar = useMemo<TSettingSnackbar>(() => {
    const show = (title: string, isSuccess: boolean) => {
      idRef.current += 1;
      setMessage({ id: idRef.current, title, isSuccess });
    };
    return {
      success: title => {
        show(title, true);
      },
      warning: title => {
        show(title, false);
      },
    };
  }, []);

  const handleClose = useCallback(() => {
    setMessage(null);
  }, []);

  return (
    <SettingSnackbarContext.Provider value={hostSnackbar ?? ownSnackbar}>
      {children}
      {!hostSnackbar && message && (
        <Snackbar
          key={message.id}
          title={message.title}
          icon={
            message.isSuccess ? "icon-regular-circle-check" : "icon-regular-triangle-exclamation"
          }
          onClose={handleClose}
          closeIconAriaLabel={closeLabel}
          shouldAutoDismiss={message.isSuccess}
        />
      )}
    </SettingSnackbarContext.Provider>
  );
};
