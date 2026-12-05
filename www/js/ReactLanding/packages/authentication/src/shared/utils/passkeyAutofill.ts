/**
 * Only one WebAuthn request can be pending at a time. The login page keeps a `conditional`
 * (autofill) passkey request pending while it is open, which would claim any passkey a dialog on
 * top of it asks for and sign in with it instead. A page registers its autofill request here; a
 * caller about to make its own request suspends autofill first and releases it when done.
 */
type PasskeyAutofill = {
  /** Aborts the pending autofill request, if any. */
  abort: () => void;
  /** Starts a new autofill request after a suspension ends. */
  rearm: () => void;
};

const registered = new Set<PasskeyAutofill>();
let suspensions = 0;

/** Registers a page's autofill request. Returns the unregister function. */
export const registerPasskeyAutofill = (autofill: PasskeyAutofill): (() => void) => {
  registered.add(autofill);
  return () => {
    registered.delete(autofill);
  };
};

/** True while some caller needs WebAuthn to itself; pages must not start an autofill request. */
export const isPasskeyAutofillSuspended = (): boolean => suspensions > 0;

/**
 * Aborts every pending autofill request and keeps them off until the returned release is called.
 * Release is idempotent; the last release re-arms them.
 */
export const suspendPasskeyAutofill = (): (() => void) => {
  suspensions += 1;
  registered.forEach(autofill => autofill.abort());
  let released = false;
  return () => {
    if (released) return;
    released = true;
    suspensions -= 1;
    if (suspensions === 0) registered.forEach(autofill => autofill.rearm());
  };
};
