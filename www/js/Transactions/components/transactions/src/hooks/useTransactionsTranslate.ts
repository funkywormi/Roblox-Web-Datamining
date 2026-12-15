import { useMemo, type ReactNode } from 'react';
import { useTranslations, type HtmlTag, type Namespace } from '@rbx/www-common/i18n';

export type TranslateFunction = (key: string, params?: Record<string, unknown>) => string;

export type TranslateHtmlFunction = (
  key: string,
  tags: readonly HtmlTag[],
  values?: Record<string, string | number | Date>
) => ReactNode;

type LooseTranslator = {
  (key: string, values?: Record<string, unknown>): string;
  has: (key: string) => boolean;
  html: TranslateHtmlFunction;
};

export const transactionsNamespace = 'Feature.Transactions';
export const groupsNamespace = 'Feature.Groups';

const asNamespace = (name: string): Namespace =>
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  name as unknown as Namespace;

const compose = (translators: readonly unknown[]): TranslateFunction => {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  const loose = translators as readonly LooseTranslator[];
  return (key, params) => {
    const translator = loose.find(candidate => candidate.has(key));
    return translator ? translator(key, params) : '';
  };
};

const composeHtml = (translators: readonly unknown[]): TranslateHtmlFunction => {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
  const loose = translators as readonly LooseTranslator[];
  return (key, tags, values) => {
    const translator = loose.find(candidate => candidate.has(key));
    return translator ? translator.html(key, tags, values) : null;
  };
};

export const useTransactionsTranslateHtml = (): TranslateHtmlFunction => {
  const transactions = useTranslations(asNamespace(transactionsNamespace));
  return useMemo(() => composeHtml([transactions]), [transactions]);
};

export const useTransactionsTranslate = (): TranslateFunction => {
  const transactions = useTranslations(asNamespace(transactionsNamespace));
  return useMemo(() => compose([transactions]), [transactions]);
};

export const useGroupRevenueSummaryTranslate = (): TranslateFunction => {
  const groups = useTranslations(asNamespace(groupsNamespace));
  const transactions = useTranslations(asNamespace(transactionsNamespace));
  return useMemo(() => compose([groups, transactions]), [groups, transactions]);
};
