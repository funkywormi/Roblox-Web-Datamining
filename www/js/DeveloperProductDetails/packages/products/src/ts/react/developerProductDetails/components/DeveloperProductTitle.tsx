import { useRef, useState } from "react";
import { Grid, Typography, IconButton, Menu, MoreHorizIcon, MenuItem } from "@rbx/ui";
import { userId } from "@rbx/core-scripts/meta/user";
import type { TranslateFunction } from "@rbx/core-scripts/legacy/react-utilities";
import { TDeveloperProductDetails } from "../../common/types/types";
import constants from "../../common/constants/constants";
import { FeatureDeveloperProducts } from "../../common/constants/translationConstants";

type DeveloperProductTitleProps = {
  developerProductDetailsData: TDeveloperProductDetails;
  translate: TranslateFunction;
};

const DeveloperProductTitle = ({
  developerProductDetailsData,
  translate,
}: DeveloperProductTitleProps): JSX.Element => {
  const [menuOpen, setMenuOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleMenuButtonClick = () => {
    setMenuOpen((oldState: boolean) => !oldState);
  };

  const abuseReportUrl = constants.url.reportAbuseRevamp(
    developerProductDetailsData.ProductId.toString(),
    userId()?.toString() ?? "",
    "developerproduct",
  );

  return (
    <Grid className="product-title-container">
      <Typography className="h1">{developerProductDetailsData.Name}</Typography>
      <IconButton
        aria-label="developer-product-details-menu"
        onClick={handleMenuButtonClick}
        ref={buttonRef}
      >
        <MoreHorizIcon />
      </IconButton>
      <Menu
        open={menuOpen}
        onClose={() => {
          setMenuOpen(false);
        }}
        anchorEl={buttonRef.current}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <MenuItem component="a" href={abuseReportUrl}>
          <Typography>{translate(FeatureDeveloperProducts.LabelReportAbuse)}</Typography>
        </MenuItem>
      </Menu>
    </Grid>
  );
};

export default DeveloperProductTitle;
