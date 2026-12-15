import React, { FunctionComponent } from 'react';
import { Button, Modal } from '@rbx/core-ui/legacy/react-style-guide';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';

interface CompletedDownloadModalProps {
  translate: TranslateFunction;
  show: boolean;
  onClose: () => void;
}

const CompletedDownloadModal: FunctionComponent<CompletedDownloadModalProps> = ({
  translate,
  show,
  onClose
}) => {
  return (
    <Modal show={show} onHide={onClose} className='transactions-modal'>
      <Modal.Header title={translate('Message.CompletingRequest')} onClose={onClose} />
      <Modal.Body>{translate('Description.DownloadPopup')}</Modal.Body>
      <Modal.Footer>
        <Button onClick={onClose} className='cancel-btn' variant={Button.variants.secondary}>
          {translate('Action.BackToTransactions')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default CompletedDownloadModal;
