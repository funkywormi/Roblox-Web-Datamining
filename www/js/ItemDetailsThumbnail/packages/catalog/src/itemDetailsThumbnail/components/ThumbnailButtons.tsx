import React from "react";
import { Button } from "react-style-guide";
import {
  withTranslations,
  type TranslateFunction,
  type WithTranslationsProps,
} from "react-utilities";
import { isAuthenticated } from "@rbx/core-scripts/meta/user";
import { buttonTranslationConfig } from "../translation.config";

type TThumbnailButtonsProps = {
  onModeButtonClick: (currentlyEnabledMode: boolean) => void;
  onTryOnButtonClick: (currentlyEnabledMode: boolean) => void;
  onPlayButtonClick: (currentlyEnabledMode: boolean) => void;
  mode3DEnabled: boolean;
  showMode3D: boolean;
  showTryOn: boolean;
  tryOnEnabled: boolean;
  modePlayEnabled: boolean;
  isAnimation: boolean;
  isBundle: boolean;
};

export function ThumbnailButtons({
  onModeButtonClick,
  onTryOnButtonClick,
  onPlayButtonClick,
  showMode3D,
  mode3DEnabled,
  showTryOn,
  tryOnEnabled,
  modePlayEnabled,
  isAnimation,
  isBundle,
  translate,
}: TThumbnailButtonsProps & WithTranslationsProps): JSX.Element {
  return (
    <div className="thumbnail-button-container">
      {showTryOn === true && (
        <Button
          className="enable-three-dee btn-control button-placement"
          variant={Button.variants.control}
          size={Button.sizes.medium}
          width={Button.widths.default}
          onClick={() => onTryOnButtonClick(tryOnEnabled)}
        >
          {tryOnEnabled === true ? translate("Label.TakeOff") : translate("Label.TryOn")}
        </Button>
      )}
      {isAnimation === false && showMode3D && isAuthenticated() && (
        <Button
          className="enable-three-dee btn-control button-placement"
          variant={Button.variants.control}
          size={Button.sizes.medium}
          width={Button.widths.default}
          onClick={() => onModeButtonClick(mode3DEnabled)}
        >
          {mode3DEnabled === true ? translate("Label.2D") : translate("Label.3D")}
        </Button>
      )}
      {isAnimation === true && isBundle === true && (
        <Button
          className="enable-three-dee btn-control button-placement"
          variant={Button.variants.control}
          size={Button.sizes.medium}
          width={Button.widths.default}
          onClick={() => onPlayButtonClick(modePlayEnabled)}
        >
          {modePlayEnabled === true ? (
            <div className="icon-bigstop" />
          ) : (
            <div className="icon-bigplay" />
          )}
        </Button>
      )}
    </div>
  );
}

export default withTranslations(ThumbnailButtons, buttonTranslationConfig);
