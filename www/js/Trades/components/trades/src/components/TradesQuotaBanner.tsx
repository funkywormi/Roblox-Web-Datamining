import { ContextBanner, Icon } from "@rbx/foundation-ui";

export type TradesQuotaBannerProps = {
  message: string;
};

export const TradesQuotaBanner = ({ message }: TradesQuotaBannerProps): JSX.Element => (
  <ContextBanner
    className="trades-quota-banner"
    density="Default"
    leading={<Icon name="icon-regular-hand-two-arrows-horizontal" size="Medium" />}
  >
    <span className="trades-quota-banner-message">{message}</span>
  </ContextBanner>
);

export default TradesQuotaBanner;
