import { useNotApprovedTranslate } from "../../providers/NotApprovedUIProvider";
import { NAPageItemConfigType } from "../ConfigTypes";

/**
 * Points users who may view their wallet to the wallet link in the header menu. generatePages adds
 * it to the last page only when the user may view their wallet.
 */
const WalletInformation = (): JSX.Element => {
  const translate = useNotApprovedTranslate();

  return <p className="text-body-large">{translate("Description.WalletInformation")}</p>;
};

const WalletInformationPageItemConfig: NAPageItemConfigType = {
  getIsVisible: () => true,
  renderComponent: WalletInformation,
  configName: "wallet-information",
};

export default WalletInformationPageItemConfig;
