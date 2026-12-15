import React, { ReactElement } from 'react';
import { groupRevenueSummaryContainerId } from './app.config';
import GroupRevenueSummaryApp from './GroupRevenueSummaryApp';
import createObservedMount from './observedMount';

const createGroupRevenueSummaryMount = (
  wrap: (app: ReactElement) => ReactElement = app => app
): (() => void) =>
  createObservedMount(groupRevenueSummaryContainerId, ({ targetid }) =>
    targetid ? wrap(<GroupRevenueSummaryApp targetId={targetid} />) : null
  );

export default createGroupRevenueSummaryMount;
