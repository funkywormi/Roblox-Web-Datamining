import React, { FunctionComponent } from 'react';
import { Button, Link, Modal } from '@rbx/core-ui/legacy/react-style-guide';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';

interface VerificationModalProps {
  translate: TranslateFunction;
  show: boolean;
  onClose: () => void;
}

const VerificationModal: FunctionComponent<VerificationModalProps> = ({
  translate,
  show,
  onClose
}) => {
  return (
    <Modal show={show} onHide={onClose} className='transactions-modal'>
      <Modal.Header title={translate('Heading.2SVRequired')} onClose={onClose} />
      <Modal.Body>{translate('Description.2SVRequired')}</Modal.Body>
      <Modal.Footer>
        <Link url='/my/account#!/security' className='btn-primary-md'>
          {translate('Action.Enable') || 'Enable'}
        </Link>
        <Button onClick={onClose} className='cancel-btn' variant={Button.variants.secondary}>
          {translate('Action.Cancel')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default VerificationModal;
