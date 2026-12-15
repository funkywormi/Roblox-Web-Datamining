import { callBehaviour } from '@rbx/core-scripts/guac';
import type { FiatPaidAccessBehavior, LegalTextBehavior } from '../ts';

export default {
  getLegalTextDisplayedBehavior: (): Promise<LegalTextBehavior> => {
    return callBehaviour<LegalTextBehavior>('legal-text-eea-uk');
  },
  getFiatPaidAccessEnabledBehavior: (): Promise<FiatPaidAccessBehavior> => {
    return Promise.resolve({ isFiatPaidAccessEnabled: true });
  }
};
