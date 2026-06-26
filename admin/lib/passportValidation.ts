export const PASSPORT_NON_WHITESPACE_MAX = 5000;

function toPlainTextForValidation(text: string): string {
  return String(text ?? "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;/gi, "'")
    .replace(/&quot;/gi, '"');
}

export function getNonWhitespaceCount(text: string): number {
  return toPlainTextForValidation(text).replace(/\s+/g, "").length;
}

export function isPassportValid(text: string): { ok: boolean; reason?: string } {
  const value = toPlainTextForValidation(text).trim();
  if (!value) {
    return { ok: true };
  }
  if (getNonWhitespaceCount(value) > PASSPORT_NON_WHITESPACE_MAX) {
    return {
      ok: false,
      reason: `Passport must be ${PASSPORT_NON_WHITESPACE_MAX} characters.`,
    };
  }
  return { ok: true };
}

export function getPassportFieldError(text: string): string | undefined {
  const result = isPassportValid(text);
  return result.ok ? undefined : result.reason;
}
