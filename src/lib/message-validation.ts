/** Requires at least one letter or digit so punctuation-only placeholders ("...") aren't sent to the model. */
export function hasMeaningfulText(value: string): boolean {
  return /[\p{L}\p{N}]/u.test(value.trim());
}
