import { authenticatedUser } from '../utils/currentUser';
import React, { useState, Fragment, FunctionComponent } from 'react';
import { IconButton, Tooltip } from '@rbx/core-ui/legacy/react-style-guide';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import { AgentType, MediaType } from '../ts';
import type { ApiError, SystemFeedbackService } from '../ts';
import { getUserConfiguration } from '../services/transactionsDataService';
import getParentInfo from '../services/parentalControlsService';
import DateRangeModal from './DateRangeModal';
import VerificationModal from './VerificationModal';
import LinkParentModal from './LinkParentModal';

interface TransactionsDownloadComponentProps {
  translate: TranslateFunction;
  systemFeedbackService: SystemFeedbackService;
  targetId: number | string | undefined;
  targetType: AgentType | string;
  transactionType: string;
}

const TransactionsDownloadComponent: FunctionComponent<TransactionsDownloadComponentProps> = ({
  translate,
  systemFeedbackService,
  targetId,
  targetType,
  transactionType
}) => {
  const { id: userId, isUnder13 } = authenticatedUser;
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [showLinkParentModal, setShowLinkParentModal] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

  const handleClick = () => {
    getUserConfiguration(userId)
      .then(multiFactorAuth => {
        const validAuthenticationMethods = multiFactorAuth.methods.filter(
          method => method.enabled && method.mediaType === MediaType.Authenticator
        );
        if (validAuthenticationMethods.length > 0) {
          if (!isUnder13) {
            setShowDownloadModal(true);
          } else {
            getParentInfo().then(parentInfo => {
              const isLinkedParents = parentInfo?.parents && parentInfo?.parents.length > 0;
              if (isLinkedParents) {
                setShowDownloadModal(true);
              } else {
                setShowLinkParentModal(true);
              }
            });
          }
        } else {
          setShowVerificationModal(true);
        }
      })
      .catch((errors?: ApiError[]) => {
        // Note: 2SV errors do not have a userFacingMessage field
        if ((errors?.length ?? 0) > 0) {
          systemFeedbackService.warning(translate('Message.UnknownError') || 'Unknown Error');
        }
      });
  };

  return (
    <Fragment>
      <DateRangeModal
        show={showDownloadModal}
        translate={translate}
        targetId={targetId}
        targetType={targetType}
        transactionType={transactionType}
        systemFeedbackService={systemFeedbackService}
        onClose={() => setShowDownloadModal(false)}
      />
      <VerificationModal
        show={showVerificationModal}
        onClose={() => setShowVerificationModal(false)}
        translate={translate}
      />
      <LinkParentModal
        show={showLinkParentModal}
        onClose={() => setShowLinkParentModal(false)}
        translate={translate}
      />
      <div className='transactions-download-csv'>
        <Tooltip
          id='transactions-download-csv-tooltip'
          placement='bottom'
          content={translate('Label.DownloadTooltip')}>
          <IconButton
            iconName='download'
            iconType={IconButton.iconTypes.download}
            size={IconButton.sizes.medium}
            onClick={handleClick}
          />
        </Tooltip>
      </div>
    </Fragment>
  );
};

export default TransactionsDownloadComponent;
