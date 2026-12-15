import classNames from 'classnames';
import React, { FunctionComponent, useCallback, useEffect, useRef, useState } from 'react';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import {
  EconomyMetadata,
  GroupRevenueSummary as GroupRevenueSummaryData,
  getGroupRevenueSummary,
  SummaryTimeFrame,
  timeFrameTranslationKeys
} from '../ts';
import { groupRevenueSummaryHash } from '../app.config';
import { getEconomyMetadata } from '../services/transactionsDataService';
import { formatNumber, getGroupRevenueTotal } from '../utils/groupRevenueSummary';

type RevenueAmountProps = {
  amount?: number;
};

const RevenueAmount: FunctionComponent<RevenueAmountProps> = ({ amount }) => {
  return (
    <td className='icon-robux-container'>
      <span className='icon-robux-16x16' />{' '}
      <span>{formatNumber(amount)}</span>
    </td>
  );
};

type RevenueRowProps = {
  label: string;
  amount?: number;
};

const RevenueRow: FunctionComponent<RevenueRowProps> = ({ label, amount }) => {
  return (
    <tr>
      <td>{label}</td>
      <RevenueAmount amount={amount} />
    </tr>
  );
};

export type GroupRevenueSummaryProps = {
  translate: TranslateFunction;
  targetId: string;
};

const GroupRevenueSummary: FunctionComponent<GroupRevenueSummaryProps> = ({
  translate,
  targetId
}) => {
  const callCount = useRef(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [currentTimeFrame, setCurrentTimeFrame] = useState<SummaryTimeFrame>(SummaryTimeFrame.Day);
  const [revenueSummary, setRevenueSummary] = useState<GroupRevenueSummaryData>();
  const [economyMetadata, setEconomyMetadata] = useState<EconomyMetadata>();
  const [loadRevenueSummaryError, setLoadRevenueSummaryError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const updateTimeFrame = useCallback(
    (timeFrame: SummaryTimeFrame) => {
      callCount.current += 1;
      const currentCallCount = callCount.current;
      setIsLoading(true);
      setCurrentTimeFrame(timeFrame);
      getGroupRevenueSummary(targetId, timeFrame).then(
        data => {
          if (currentCallCount === callCount.current) {
            setLoadRevenueSummaryError(false);
            setRevenueSummary(data);
            setIsLoading(false);
          }
        },
        () => {
          if (currentCallCount === callCount.current) {
            setLoadRevenueSummaryError(true);
            setIsLoading(false);
          }
        }
      );
    },
    [targetId]
  );

  useEffect(() => {
    getEconomyMetadata().then(
      (metadata: EconomyMetadata) => setEconomyMetadata(metadata),
      () => setEconomyMetadata(undefined)
    );
    updateTimeFrame(SummaryTimeFrame.Day);
  }, [updateTimeFrame]);

  useEffect(() => {
    if (!isDropdownOpen) {
      return undefined;
    }
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('click', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('click', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isDropdownOpen]);

  const getTimeFrameLabel = (timeFrame: SummaryTimeFrame) =>
    translate(timeFrameTranslationKeys[timeFrame]) || timeFrame;

  const selectTimeFrame = (event: React.SyntheticEvent, timeFrame: SummaryTimeFrame) => {
    event.preventDefault();
    setIsDropdownOpen(false);
    updateTimeFrame(timeFrame);
  };

  const onTimeFrameKeyDown = (event: React.KeyboardEvent, timeFrame: SummaryTimeFrame) => {
    if (event.key === 'Enter' || event.key === ' ') {
      selectTimeFrame(event, timeFrame);
    }
  };

  const immersiveAdPayouts = revenueSummary?.immersiveAdPayouts;
  const isImmersiveAdPayoutsShown =
    (immersiveAdPayouts !== undefined && immersiveAdPayouts > 0) ||
    (immersiveAdPayouts === 0 && !!revenueSummary?.isShowImmersiveAdPayoutSummaryOnZeroEnabled);
  const subscriptionPayouts = revenueSummary?.subscriptionPayouts ?? 0;
  const subscriptionClawbacks = revenueSummary?.subscriptionClawbacks ?? 0;
  const individualToGroupRobux = revenueSummary?.individualToGroupRobux ?? 0;

  return (
    <React.Fragment>
      <div className='container-header'>
        <h2 className='title-with-input'>{translate('Label.Summary')}</h2>
        <div className='input-group'>
          <div
            ref={dropdownRef}
            className={classNames('input-group-btn group-dropdown', { open: isDropdownOpen })}>
            <button
              type='button'
              className='input-dropdown-btn dropdown-toggle'
              aria-haspopup='true'
              aria-expanded={isDropdownOpen}
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
              <span className='rbx-selection-label' title={currentTimeFrame}>
                {getTimeFrameLabel(currentTimeFrame)}
              </span>
              <span className='icon-down-16x16' />
            </button>
            <ul className='dropdown-menu time-frame-dropdown' role='menu'>
              {Object.values(SummaryTimeFrame).map(timeFrame => (
                <li key={timeFrame}>
                  <a
                    href={groupRevenueSummaryHash}
                    onClick={event => selectTimeFrame(event, timeFrame)}
                    onKeyDown={event => onTimeFrameKeyDown(event, timeFrame)}>
                    {getTimeFrameLabel(timeFrame)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className='section'>
        {loadRevenueSummaryError ? (
          <div className='section-content-off'>{translate('Message.UnableToLoadRevenue')}</div>
        ) : (
          <table className={classNames('table section-content', { faded: isLoading })}>
            <tbody className='border-bottom'>
              <tr>
                <th>{translate('Heading.Categories')}</th>
                <th>{translate('Heading.GroupAmount')}</th>
              </tr>
              <RevenueRow
                label={translate('Label.SaleOfGoods')}
                amount={revenueSummary?.itemSaleRobux}
              />
              {economyMetadata?.isPublishingAdvanceRebatePageEnabled && (
                <RevenueRow
                  label={translate('Label.PublishingAdvanceRebates')}
                  amount={revenueSummary?.publishingAdvanceRebates}
                />
              )}
              {economyMetadata?.isGroupCommissionsPageEnabled && (
                <RevenueRow
                  label={translate('Label.Commissions')}
                  amount={revenueSummary?.commissionRobux}
                />
              )}
              <RevenueRow
                label={translate('Label.GroupPayouts')}
                amount={revenueSummary?.groupPayoutRobux}
              />
              <RevenueRow
                label={translate('Label.CommunityCreatorRewards')}
                amount={revenueSummary?.creatorRewardsPayoutRobux}
              />
              {isImmersiveAdPayoutsShown && (
                <RevenueRow
                  label={translate('Label.ImmersiveAdPayouts')}
                  amount={immersiveAdPayouts}
                />
              )}
              {subscriptionPayouts > 0 && (
                <RevenueRow
                  label={translate('Label.SubscriptionsPayouts')}
                  amount={subscriptionPayouts}
                />
              )}
              {subscriptionClawbacks > 0 && (
                <RevenueRow
                  label={translate('Label.SubscriptionsPayoutReversals')}
                  amount={-1 * subscriptionClawbacks}
                />
              )}
            </tbody>

            <tfoot>
              <RevenueRow
                label={translate('Label.Total')}
                amount={getGroupRevenueTotal(revenueSummary, economyMetadata)}
              />

              <tr className='pending'>
                <td className='pending-sales'>
                  <span>{translate('Label.PendingRobux')}</span>
                </td>
                <RevenueAmount amount={revenueSummary?.pendingRobux} />
              </tr>

              <tr>
                <td />
              </tr>

              {individualToGroupRobux > 0 && (
                <RevenueRow
                  label={translate('Label.IndividualToGroupTotal')}
                  amount={individualToGroupRobux}
                />
              )}
            </tfoot>
          </table>
        )}
      </div>
    </React.Fragment>
  );
};

export default GroupRevenueSummary;
