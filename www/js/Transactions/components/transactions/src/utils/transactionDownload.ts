import { TransactionType } from '../ts';
import type { EconomyMetadata } from '../ts';

export default function getIsTransactionDownloadEnabled(
  transactionType: string,
  economyMetadata: EconomyMetadata
): boolean | undefined {
  switch (transactionType) {
    case TransactionType.Sale:
      return economyMetadata.isTransactionsRecordsDownloadEnabled;
    case TransactionType.AffiliateSale:
      return economyMetadata.isCommissionRecordsDownloadEnabled;
    case TransactionType.LicensingPayment:
      return economyMetadata.IsIpLicenseTransactionsDownloadEnabled;
    default:
      return false;
  }
}

export { getIsTransactionDownloadEnabled };
