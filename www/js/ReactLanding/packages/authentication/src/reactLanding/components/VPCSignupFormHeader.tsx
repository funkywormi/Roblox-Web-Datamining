import React from "react";
import {
  useTranslation,
  type WithTranslationsProps,
} from "@rbx/core-scripts/legacy/react-utilities";
import {
  signupFormStrings,
  vpcExperimentLayer,
  experimentVariables,
} from "../constants/signupConstants";
import { signupTranslationConfig } from "../translation.config";
import "../css/signup.css";
import useExperiments from "@rbx/authentication-common/hooks/useExperiments";
import useSignupAuditContent from "../hooks/useSignupAuditContent";

export type vpcSignupHeaderProps = {
  translate: WithTranslationsProps["translate"];
};

const SignupFormHeader = ({ translate }: vpcSignupHeaderProps): JSX.Element => {
  const {
    [experimentVariables.isParentSignUpDescriptionExperimentEnabled]:
      isParentSignUpDescriptionExperimentEnabled,
  } = useExperiments(vpcExperimentLayer);
  const birthdateSelectionString = isParentSignUpDescriptionExperimentEnabled
    ? signupFormStrings.SelectBirthdateExp
    : signupFormStrings.SelectBirthdate;

  useSignupAuditContent(birthdateSelectionString, translate);

  return (
    <div className="flex flex-col text-align-x-left padding-bottom-xxlarge">
      <h1 className="text-heading-medium content-emphasis margin-none">
        {translate(signupFormStrings.FinishAccountCreation)}
      </h1>
      <span className="text-body-medium content-default">
        {translate(birthdateSelectionString)}
      </span>
    </div>
  );
};

export default SignupFormHeader;
