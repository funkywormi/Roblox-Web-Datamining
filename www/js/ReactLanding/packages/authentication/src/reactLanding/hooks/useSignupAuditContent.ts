import { useMemo } from "react";
import type { WithTranslationsProps } from "@rbx/core-scripts/legacy/react-utilities";
import { signupTranslationConfig } from "../translation.config";
import { createAuditContent } from "../utils/createAuditContentUtil";
import { useCapturedAuditContent, useAdditionalAuditContent } from "./useAuditContent";

export type UseSignupAuditContentOptions = {
  translationParameters?: Record<string, string>;
  additionalAuditKey?: string | null;
  additionalAuditValue?: string;
};

/**
 * Custom hook to handle audit content for signup form fields
 * Encapsulates the pattern of creating a full translation key, memoizing audit content,
 * and registering it with the audit content store
 *
 * @param translationKey - The field-specific translation key (e.g., signupFormStrings.Password), or null to register nothing
 * @param translate - Translation function from withTranslations
 * @param options - Optional configuration object
 * @param options.translationParameters - Parameters for translation placeholders (e.g., links, spans)
 * @param options.additionalAuditKey - Key for additional audit content (conditional, can be null)
 * @param options.additionalAuditValue - Value for additional audit content
 */
const useSignupAuditContent = (
  translationKey: string | null,
  translate: WithTranslationsProps["translate"],
  options?: UseSignupAuditContentOptions,
): void => {
  const fullTranslationKey = translationKey
    ? `${signupTranslationConfig.feature}.${translationKey}`
    : null;

  const auditContent = useMemo(
    () =>
      createAuditContent(
        translationKey,
        signupTranslationConfig.feature,
        translate,
        options?.translationParameters,
      ),
    [translationKey, translate, options?.translationParameters],
  );

  useCapturedAuditContent(fullTranslationKey, auditContent);

  useAdditionalAuditContent(options?.additionalAuditKey, options?.additionalAuditValue || "");
};

export default useSignupAuditContent;
