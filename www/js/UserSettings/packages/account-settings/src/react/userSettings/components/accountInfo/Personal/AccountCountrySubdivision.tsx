import { useTranslation } from "react-utilities";
import { useGetAccountCountryQuery } from "../../../../apis/accountSettingsApi";
import { SettingsInfoRow } from "@rbx/account-settings-entry-points/settingsComponents";
import accountInfoTranslationConstants from "../../../constants/contentConstants/accountInfoTranslationConstants";

const accountCountryTranslationConstants = accountInfoTranslationConstants.accountCountry;

const AccountCountrySubdivision = (): JSX.Element => {
  const { translate } = useTranslation();
  const { data: accountCountry } = useGetAccountCountryQuery();

  // If no subdivision data, use account country, otherwise show unknown
  const accountCountryValue =
    accountCountry?.value?.localizedSubdivision ??
    accountCountry?.value?.localizedName ??
    translate(accountCountryTranslationConstants.unknownLocation);

  // Read-only: the account location can't be changed here.
  return (
    <SettingsInfoRow
      idPrefix="account-info-location"
      label={translate(accountCountryTranslationConstants.accountLocationTitle)}
      value={accountCountryValue}
    />
  );
};

export default AccountCountrySubdivision;
