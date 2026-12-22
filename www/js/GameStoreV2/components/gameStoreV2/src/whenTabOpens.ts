/**
 * Calls `onOpen` once the Bootstrap tab pane `tabId` is shown, or right away if it's already
 * shown or isn't on the page (the standalone store section). Bootstrap fires `shown.bs.tab`
 * through jQuery, not the DOM, so this watches the pane's `active` class instead.
 */
const whenTabOpens = (tabId: string | undefined, onOpen: () => void): void => {
  const tabPane = tabId ? document.getElementById(tabId) : null;
  if (!tabPane || tabPane.classList.contains("active")) {
    onOpen();
    return;
  }

  const observer = new MutationObserver(() => {
    if (tabPane.classList.contains("active")) {
      observer.disconnect();
      onOpen();
    }
  });
  observer.observe(tabPane, { attributes: true, attributeFilter: ["class"] });
};

export default whenTabOpens;
