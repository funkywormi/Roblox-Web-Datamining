import classNames from 'classnames';
import React, { FunctionComponent, useMemo } from 'react';
import { Link } from '@rbx/core-ui/legacy/react-style-guide';
import { Thumbnail2d, DefaultThumbnailSize } from '@rbx/thumbnails';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import {
  getThumbnailTargetForItem,
  urlService,
  TransactionOriginType,
  TransactionItemType,
  TransactionItem,
  TransactionSubType,
  Agent
} from '../ts';
import LicensedTooltip from './LicensedTooltip';
import ItemDescription from './ItemDescription';

export interface ItemComponentProps {
  item?: TransactionItem | null;
  transactionType: TransactionOriginType;
  translate: TranslateFunction;
  created?: string;
  transactionSubtype?: TransactionSubType | null;
  recipient?: Agent | null;
}

// Set of transaction types that should have the 'item-sale-format' class
const SALE_FORMAT_TRANSACTION_TYPES = new Set([
  TransactionOriginType.Sale,
  TransactionOriginType.Purchase,
  TransactionOriginType.AffiliateSale,
  TransactionOriginType.AffiliatePayout,
  TransactionOriginType.Renewal,
  TransactionOriginType.PrivateServerEngagementPayout
]);

const ItemComponent: FunctionComponent<ItemComponentProps> = ({
  item,
  transactionType,
  translate,
  created,
  transactionSubtype,
  recipient
}) => {
  const thumbnailTarget = useMemo(() => getThumbnailTargetForItem(item), [item]);

  const formattedPlaceUrl = urlService.getPlaceUrl(item);
  const showPlaceName = item?.type !== TransactionItemType.Place && !!item?.place;

  return (
    <div
      className={classNames('item-format', {
        'item-sale-format': SALE_FORMAT_TRANSACTION_TYPES.has(transactionType)
      })}>
      {thumbnailTarget && (
        <span className='item-card-image'>
          <Thumbnail2d
            type={thumbnailTarget.type}
            targetId={thumbnailTarget.targetId}
            size={DefaultThumbnailSize}
          />
        </span>
      )}
      <div className='item-description'>
        <div>
          <ItemDescription
            item={item}
            transactionType={transactionType}
            translate={translate}
            created={created}
            transactionSubtype={transactionSubtype}
            recipient={recipient}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
          {showPlaceName &&
            (formattedPlaceUrl ? (
              <Link url={formattedPlaceUrl} className='item-card-label text-link text-overflow'>
                {item?.place?.name}
              </Link>
            ) : (
              <div className='item-card-label'>{item?.place?.name}</div>
            ))}
          <LicensedTooltip includeSeparator={showPlaceName} item={item} translate={translate} />
        </div>
        {item && item.payoutDescription && (
          <div className='item-card-label text-overflow'>{item.payoutDescription}</div>
        )}
      </div>
    </div>
  );
};

export default ItemComponent;
