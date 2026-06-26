/** Collapse consecutive whitespace to a single space (emails/passwords: one space at a time). */
export function collapseMultipleSpaces(value: string): string {
  return value.replace(/\s{2,}/g, ' ');
}
