import {
  DEFAULT_BLOCK_TYPE,
  Document,
  hasRichTextContent as hasRichTextContentRbx
} from '@rbx/richtext';
import { getPlaintext } from '@rbx/richtext-editor';
import { MessageContent, MessageContentRaw } from '../types';

export type MessageContentFragment = {
  content?: string;
  slate?: string;
};

export const createMessageContentFragment = (content: MessageContent): MessageContentFragment => {
  if (content.slate) {
    return {
      slate: typeof content.slate === 'string' ? content.slate : JSON.stringify(content.slate)
    };
  }

  return { content: content.plainText || '' };
};

export const parseDocument = (content: MessageContentRaw): Document | undefined => {
  if (content.slate) {
    // attempt to parse slate content only if its a string
    if (typeof content.slate === 'string') {
      try {
        return JSON.parse(content.slate) as Document;
      } catch (e) {
        // return undefined if parsing fails
      }
    } else if (typeof content.slate === 'object') {
      return content.slate;
    }
  }

  return undefined;
};

// Keep the source available to editors and reporting; only display consumers select translations.
export const getDisplayContent = (
  original: MessageContent,
  translated?: MessageContentRaw | null
): MessageContent => {
  if (!translated) return original;

  const slate = parseDocument(translated);
  if (slate?.type === 'document' && Array.isArray(slate.children)) {
    return { plainText: translated.plainText ?? undefined, slate };
  }

  return translated.plainText != null ? { plainText: translated.plainText } : original;
};

// The inverse of `getPlaintext`, which puts each block on its own line.
export const createSimpleSlateContent = (text: string): MessageContent => {
  return {
    slate: {
      type: 'document',
      children: text.split(/\r?\n/).map(line => ({
        type: DEFAULT_BLOCK_TYPE,
        children: [{ text: line }]
      }))
    }
  };
};

export const hasRichTextContent = (content: MessageContent): boolean => {
  const document = parseDocument(content);
  return document ? hasRichTextContentRbx(document) : false;
};

// Flattens a MessageContent to plain text: returns `plainText` directly when the field is plain,
// otherwise delegates to @rbx/richtext-editor's `getPlaintext`.
export const getPlainText = (content: MessageContent): string => {
  if (content.plainText) {
    return content.plainText;
  }
  const document = parseDocument(content);
  return document ? getPlaintext(document) : '';
};

// The API format follows the rich text read feature, which can differ from the editor the rich text
// write feature selects.
// Drops the Slate: groups-api rejects Slate from callers without rich text write.
export const toPlainTextEditorContent = (content: MessageContent): MessageContent => ({
  plainText: getPlainText(content)
});

export const toRichTextEditorContent = (content: MessageContent): MessageContent => {
  const slate = parseDocument(content);
  if (slate) {
    return { slate };
  }
  if (content.plainText) {
    return createSimpleSlateContent(content.plainText);
  }
  return content;
};
