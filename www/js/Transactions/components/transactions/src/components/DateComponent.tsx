import React, { Fragment, FunctionComponent } from 'react';
import Intl from '@rbx/core-scripts/intl';

interface DateComponentProps {
  date: Date;
  small?: boolean;
}

const DateComponent: FunctionComponent<DateComponentProps> = ({ date, small = false }) => {
  const smallScreenDateDivider = ' | ';

  const intl = new Intl();
  const dateTimeFormatter = intl.getDateTimeFormatter();
  const dateTime = dateTimeFormatter.getCustomDateTime(date, {
    year: '2-digit',
    month: '2-digit',
    day: '2-digit'
  });
  const hourTime = dateTimeFormatter.getCustomDateTime(date, {
    hour: 'numeric',
    minute: 'numeric'
  });

  return small ? (
    <Fragment>
      <span>{dateTime}</span>
      <span>{smallScreenDateDivider}</span>
      <span>{hourTime}</span>
    </Fragment>
  ) : (
    <Fragment>
      <div>{dateTime}</div>
      <div>{hourTime}</div>
    </Fragment>
  );
};

export default DateComponent;
