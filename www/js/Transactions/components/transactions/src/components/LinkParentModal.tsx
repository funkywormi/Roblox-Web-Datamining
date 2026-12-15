import React, { FunctionComponent } from 'react';
import { Modal } from '@rbx/core-ui/legacy/react-style-guide';
import { TranslateFunction, useTransactionsTranslateHtml } from '../hooks/useTransactionsTranslate';
import { getParentalControlsUrl } from '../utils/urlHelper';

interface LinkParentModalProps {
  translate: TranslateFunction;
  show: boolean;
  onClose: () => void;
}

const LinkParentModal: FunctionComponent<LinkParentModalProps> = ({ translate, show, onClose }) => {
  const translateHtml = useTransactionsTranslateHtml();
  const parentalControlsUrl = getParentalControlsUrl();
  return (
    <Modal show={show} onHide={onClose} className='transactions-modal'>
      <Modal.Header title={translate('Heading.AddParent')} onClose={onClose} />
      <Modal.Body>
        <p>
          {translateHtml('Description.AddParent', [
            {
              opening: 'linkStart',
              closing: 'linkEnd',
              render: children => (
                // eslint-disable-next-line react/jsx-no-target-blank
                <a className='text-link' target='_blank' href={parentalControlsUrl}>
                  {children}
                </a>
              )
            }
          ])}
        </p>
      </Modal.Body>
    </Modal>
  );
};

export default LinkParentModal;
