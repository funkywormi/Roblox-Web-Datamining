/**
 * Splits translated copy on newlines, trimming each line and dropping empties. Policy education
 * descriptions and bullet lists are authored as a single newline-separated string in Translations
 * Hub, so we split them into individual paragraphs/bullets for rendering.
 */
export const splitByNewlines = (text: string): string[] =>
  text
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);
