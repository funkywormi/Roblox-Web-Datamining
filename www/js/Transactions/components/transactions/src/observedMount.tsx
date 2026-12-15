import { ReactElement } from 'react';
import { unmountComponentAtNode } from 'react-dom';
import { renderWithErrorBoundary } from '@rbx/core-scripts/react';

const createObservedMount = (
  containerId: string,
  renderApp: (dataset: DOMStringMap) => ReactElement | null
): (() => void) => {
  let mountedContainer: HTMLElement | null = null;
  let mountedDataset = '';
  let observer: MutationObserver | null = null;

  const update = () => {
    if (mountedContainer && !document.documentElement.contains(mountedContainer)) {
      unmountComponentAtNode(mountedContainer);
      mountedContainer = null;
    }
    const container = document.getElementById(containerId);
    if (!container) {
      return;
    }
    const dataset = JSON.stringify(container.dataset);
    if (container === mountedContainer && dataset === mountedDataset) {
      return;
    }
    const app = renderApp(container.dataset);
    if (app) {
      mountedContainer = container;
      mountedDataset = dataset;
      renderWithErrorBoundary(app, container);
    }
  };

  return () => {
    update();
    if (!observer) {
      observer = new MutationObserver(update);
      observer.observe(document, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-targetid']
      });
    }
  };
};

export default createObservedMount;
