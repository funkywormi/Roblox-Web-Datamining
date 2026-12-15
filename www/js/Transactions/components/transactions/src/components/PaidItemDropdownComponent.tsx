import React, { FunctionComponent } from 'react';
import { Dropdown } from '@rbx/core-ui/legacy/react-style-guide';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import type { DropdownItemWithClick } from './legacyStyleGuideTypes';
import {
  PRICING_TYPE_FIAT_PAID_ACCESS,
  PRICING_TYPE_PAID_AND_LIMITED,
  PRICING_TYPE_ALL
} from '../constants/itemPricingTypeConstants';

interface PaidItemSelectionDropdownProps {
  itemPricingType: string;
  setItemPricingType: (itemPricingType: string) => void;
  translate: TranslateFunction;
  isFiatPaidAccessEnabled?: boolean;
}

const PaidItemSelectionDropdown: FunctionComponent<PaidItemSelectionDropdownProps> = ({
  itemPricingType,
  setItemPricingType,
  translate,
  isFiatPaidAccessEnabled = false
}) => {
  const DropdownItem = Dropdown.Item as DropdownItemWithClick;
  let currSelectionLabel: string | undefined;
  if (itemPricingType === PRICING_TYPE_PAID_AND_LIMITED) {
    currSelectionLabel = translate('Label.PaidAndLimited') || 'Paid & Limited Items';
  } else if (itemPricingType === PRICING_TYPE_ALL) {
    currSelectionLabel = translate('Label.AllItems') || 'All Items';
  }

  if (isFiatPaidAccessEnabled && itemPricingType === PRICING_TYPE_FIAT_PAID_ACCESS) {
    currSelectionLabel = translate('Label.FiatPaidAccess') || 'Paid Access in Local Currency';
  }

  return (
    <div className='transaction-paid-items-dropdown dropdown-btn'>
      <label
        id='items-selection-label'
        htmlFor='items-selection'
        className='font-caption-header text'>
        {translate('Label.SaleType') || 'Sale Type'}
      </label>
      <Dropdown currSelectionLabel={currSelectionLabel} id='paid-items-selection'>
        <DropdownItem
          key='paidAndLimited'
          onClick={() => setItemPricingType(PRICING_TYPE_PAID_AND_LIMITED)}
          active={itemPricingType === PRICING_TYPE_PAID_AND_LIMITED}>
          {translate('Label.PaidAndLimited') || 'Paid & Limited Items'}
        </DropdownItem>
        {isFiatPaidAccessEnabled && (
          <DropdownItem
            key='fiatPaidAccess'
            onClick={() => setItemPricingType(PRICING_TYPE_FIAT_PAID_ACCESS)}
            active={itemPricingType === PRICING_TYPE_FIAT_PAID_ACCESS}>
            {translate('Label.FiatPaidAccess') || 'Paid Access in Local Currency'}
          </DropdownItem>
        )}
        <DropdownItem
          key='all'
          onClick={() => setItemPricingType(PRICING_TYPE_ALL)}
          active={itemPricingType === PRICING_TYPE_ALL}>
          {translate('Label.AllItems') || 'All Items'}
        </DropdownItem>
      </Dropdown>
    </div>
  );
};

export default PaidItemSelectionDropdown;
