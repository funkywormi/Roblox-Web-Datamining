import React from 'react';
import { render, unmountComponentAtNode } from 'react-dom';
import { groupRevenueSummaryContainerId } from './app.config';
import GroupRevenueSummaryApp from './GroupRevenueSummaryApp';

const createGroupRevenueSummaryMount = (): (() => void) => {
  let mountedContainer: HTMLElement | null = null;
  let observer: MutationObserver | null = null;

  const update = () => {
    if (mountedContainer && !document.documentElement.contains(mountedContainer)) {
      unmountComponentAtNode(mountedContainer);
      mountedContainer = null;
    }
    const container = document.getElementById(groupRevenueSummaryContainerId);
    const targetId = container?.dataset.targetid;
    if (container && targetId && container !== mountedContainer) {
      mountedContainer = container;
      render(<GroupRevenueSummaryApp targetId={targetId} />, container);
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

export default createGroupRevenueSummaryMount;
