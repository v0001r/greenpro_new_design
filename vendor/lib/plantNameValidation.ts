export const PLANT_NAME_MIN_LENGTH = 3;
export const PLANT_NAME_MAX_LENGTH = 75;
export const PLANT_NAME_ALLOWED_REGEX = /^[A-Za-z0-9&\- ]+$/;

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

/** Live input: letters, numbers, spaces, hyphen, ampersand; single spaces; max length. */
export function sanitizePlantNameInput(raw: string): string {
  let value = String(raw).replace(/\u00a0/g, ' ');
  value = value.replace(/<[^>]*>/g, '');
  value = value.replace(/\p{Extended_Pictographic}/gu, '');
  value = value.replace(/[^A-Za-z0-9&\- ]/g, '');
  value = collapseSpaces(value);
  value = value.replace(/^ +/, '');
  if (value.length > PLANT_NAME_MAX_LENGTH) {
    value = value.slice(0, PLANT_NAME_MAX_LENGTH);
  }
  return value;
}

export function getPlantNameValidationError(raw: string): string | undefined {
  const trimmed = sanitizePlantNameInput(raw).trim();
  if (!trimmed) return 'Plant name is required';
  if (trimmed.length < PLANT_NAME_MIN_LENGTH) {
    return `Plant name must be at least ${PLANT_NAME_MIN_LENGTH} characters`;
  }
  if (trimmed.length > PLANT_NAME_MAX_LENGTH) {
    return `Plant name must be ${PLANT_NAME_MAX_LENGTH} characters or less`;
  }
  if (hasConsecutiveSpaces(trimmed)) return 'Only one space is allowed at a time';
  if (containsHtmlTags(trimmed)) return 'HTML tags are not allowed';
  if (containsEmoji(trimmed)) return 'Emoji is not allowed';
  if (!PLANT_NAME_ALLOWED_REGEX.test(trimmed)) {
    return 'Only letters, numbers, spaces, hyphen, and ampersand are allowed';
  }
  return undefined;
}

/** Live typing: min/max length only (required and other rules run on submit). */
export function getPlantNameLengthValidationError(raw: string): string | undefined {
  const sanitized = sanitizePlantNameInput(raw);
  const trimmed = sanitized.trim();
  if (!trimmed) return undefined;
  if (trimmed.length < PLANT_NAME_MIN_LENGTH) {
    return `Plant name must be at least ${PLANT_NAME_MIN_LENGTH} characters`;
  }
  if (sanitized.length >= PLANT_NAME_MAX_LENGTH) {
    return "Maximum 75 characters are allowed.";
  }
  return undefined;
}

export function normalizePlantNameForSubmit(raw: string): string {
  return sanitizePlantNameInput(raw).trim();
}
