import React, { useState, useEffect, Fragment, FunctionComponent } from 'react';
import { Button, DatePicker, Modal } from '@rbx/core-ui/legacy/react-style-guide';
import dataStores from '@rbx/core-scripts/data-store';
import { endOfToday } from '@rbx/core-scripts/util/date';
import { TranslateFunction } from '../hooks/useTransactionsTranslate';
import { AgentType, DEFAULT_LANGUAGE_ID, DEFAULT_EARLIEST_YEAR_DIFF } from '../ts';
import type { ApiError, SystemFeedbackService } from '../ts';
import type { DatePickerOptions } from './legacyStyleGuideTypes';
import { requestSalesReportDownload } from '../services/transactionsDataService';
import CompletedDownloadModal from './CompletedDownloadModal';
import { useEconomyMetadata } from '../hooks/useEconomyMetadata';

const { localeDataStore } = dataStores;
const REQUEST_IN_PROGRESS_CODE = 31;

interface DatePickerInstance {
  setDate: (date: Date, triggerChange: boolean) => void;
}

interface DateRangeModalProps {
  translate: TranslateFunction;
  systemFeedbackService: SystemFeedbackService;
  targetId: number | string | undefined;
  targetType: AgentType | string;
  transactionType: string;
  show: boolean;
  onClose: () => void;
}

const DateRangeModal: FunctionComponent<DateRangeModalProps> = ({
  translate,
  systemFeedbackService,
  targetId,
  targetType,
  transactionType,
  show,
  onClose
}) => {
  const [userLanguageCode, setUserLanguageCode] = useState<string>(DEFAULT_LANGUAGE_ID);
  const [datePicker, setDatePicker] = useState<DatePickerInstance | null>(null);
  const [dateRange, setDateRange] = useState<Date[]>([]);
  const [showCompletedDownloadModal, setShowCompletedDownloadModal] = useState(false);
  const [downloadDisabled, setDownloadDisabled] = useState(false);
  const { metadata } = useEconomyMetadata();

  const handleCalendarReady = (
    selectedDates: Date[],
    dateStr: string,
    instance: DatePickerInstance
  ) => {
    setDatePicker(instance);
  };

  const handleCalendarChanged = (selectedDates: Date[]) => {
    if (selectedDates.length < 1) {
      return;
    }
    const selectedDate = selectedDates[0]!;

    const start = new Date(
      Date.UTC(selectedDate.getFullYear(), selectedDate.getMonth(), 1, 0, 0, 0, 0)
    );
    const end = new Date(
      Date.UTC(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0, 23, 59, 59, 999)
    );

    setDateRange([start, end]);
  };

  const handleSalesReportDownload = () => {
    // Disable download button to prevent spamming
    setDownloadDisabled(true);
    requestSalesReportDownload(targetId, targetType, dateRange, transactionType)
      .then(_ => {
        onClose();
        setShowCompletedDownloadModal(true);
      })
      .catch((errors?: ApiError[]) => {
        onClose();
        if ((errors?.length ?? 0) > 0 && errors![0]!.code === REQUEST_IN_PROGRESS_CODE) {
          systemFeedbackService.success(
            translate('Response.ReportGenerationInProgress') ||
              'Your request is being processed. You will be notified via email once your report is generated.'
          );
        } else if ((errors?.length ?? 0) > 0 && errors![0]?.userFacingMessage) {
          systemFeedbackService.warning(errors![0]!.userFacingMessage!);
        } else {
          systemFeedbackService.warning(translate('Message.UnknownError'));
        }
      })
      .finally(() => setDownloadDisabled(false));
  };

  const options: DatePickerOptions = {
    mode: 'single',
    onReady: handleCalendarReady,
    onChange: handleCalendarChanged,
    locale: userLanguageCode as DatePickerOptions['locale'],
    position: 'below',
    wrap: true,
    inline: true,
    minDate: new Date(
      new Date().getFullYear() -
        (metadata!.transactionRecordsDownloadEarliestYearDiff ?? DEFAULT_EARLIEST_YEAR_DIFF),
      0,
      1
    ),
    maxDate: endOfToday()
  };

  useEffect(() => {
    if (datePicker) {
      const now = new Date();
      const initStart = new Date(now.getFullYear(), now.getMonth(), 1);
      initStart.setUTCHours(0, 0, 0);
      const initEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      initEnd.setUTCHours(23, 59, 999);
      setDateRange([initStart, initEnd]);
      datePicker.setDate(now, true);
    }
    // Note user must already be authenticated at this point
    localeDataStore.getUserLocale().then(response => {
      if (response.data?.ugc?.language?.languageCode) {
        setUserLanguageCode(response.data.ugc.language.languageCode);
      }
    });
  }, [datePicker]);

  return (
    <Fragment>
      <CompletedDownloadModal
        show={showCompletedDownloadModal}
        onClose={() => setShowCompletedDownloadModal(false)}
        translate={translate}
      />
      <Modal show={show} onHide={onClose} className='transactions-modal'>
        <Modal.Header title={translate('Description.DateRangeSelection')} onClose={onClose} />
        <Modal.Body>
          <p className='text'>
            {translate('Description.DownloadMonthInstructions') ||
              'Please select the month of the transactions you want to download.'}
          </p>
          <div className='transactions-date-picker-container'>
            <DatePicker
              options={options}
              languageCode={userLanguageCode}
              plugin={DatePicker.pluginType.MonthSelect}
            />
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button onClick={handleSalesReportDownload} isDisabled={downloadDisabled}>
            {translate('Action.Download')}
          </Button>
        </Modal.Footer>
      </Modal>
    </Fragment>
  );
};

export default DateRangeModal;
