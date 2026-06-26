export const CITY_MAX_LENGTH = 100;
export const CITY_ALLOWED_REGEX = /^[A-Za-z&\-' ]+$/;

function collapseSpaces(value: string): string {
  return value.replace(/\s{2,}/g, ' ');
}

export function hasConsecutiveSpaces(value: string): boolean {
  return /\s{2,}/.test(value);
}

export function containsHtmlTags(value: string): boolean {
  return /<[^>]*>/i.test(value);
}

export function containsEmoji(value: string): boolean {
  return /\p{Extended_Pictographic}/u.test(value);
}

/** Live input: letters, spaces, hyphen, ampersand, apostrophe; no numbers; single spaces; max length. */
export function sanitizeCityInput(raw: string): string {
  let value = String(raw).replace(/\u00a0/g, ' ');
  value = value.replace(/<[^>]*>/g, '');
  value = value.replace(/\p{Extended_Pictographic}/gu, '');
  value = value.replace(/[^A-Za-z&\-' ]/g, '');
  value = collapseSpaces(value);
  value = value.replace(/^ +/, '');
  if (value.length > CITY_MAX_LENGTH) {
    value = value.slice(0, CITY_MAX_LENGTH);
  }
  return value;
}

export function getCityValidationError(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return 'City is required';
  if (/^\d+$/.test(trimmed)) return 'City cannot contain only numbers';
  if (!/[A-Za-z]/.test(trimmed)) return 'City cannot contain only special characters';
  if (trimmed.length > CITY_MAX_LENGTH) {
    return `City must be ${CITY_MAX_LENGTH} characters or less`;
  }
  if (hasConsecutiveSpaces(raw)) return 'Only one space is allowed at a time';
  if (containsHtmlTags(raw)) return 'HTML tags are not allowed';
  if (containsEmoji(raw)) return 'Emoji is not allowed';
  if (!CITY_ALLOWED_REGEX.test(trimmed)) {
    return 'Only letters, spaces, hyphen, ampersand, and apostrophe are allowed';
  }
  return undefined;
}

export function normalizeCityForSubmit(raw: string): string {
  return sanitizeCityInput(raw).trim();
}
