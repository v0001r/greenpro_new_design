export const PLANT_NAME_MIN_LENGTH = 3;
export const PLANT_NAME_MAX_LENGTH = 75;
export const PLANT_NAME_ALLOWED_REGEX = /^[A-Za-z0-9&\- ]+$/;

function collapseSpaces(value: string): string {
  return value.replace(/\s{2,}/g, " ");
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

/** Live input: allowed charset, no HTML/emoji, single spaces, max length. */
export function sanitizePlantNameInput(raw: string): string {
  let value = String(raw).replace(/\u00a0/g, " ");
  value = value.replace(/<[^>]*>/g, "");
  value = value.replace(/\p{Extended_Pictographic}/gu, "");
  value = value.replace(/[^A-Za-z0-9&\- ]/g, "");
  value = collapseSpaces(value);
  value = value.replace(/^ +/, "");
  if (value.length > PLANT_NAME_MAX_LENGTH) {
    value = value.slice(0, PLANT_NAME_MAX_LENGTH);
  }
  return value;
}

export function getPlantNameValidationError(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return "Plant name is required";
  if (raw !== trimmed) return "Remove spaces from the start or end of the plant name";
  if (hasConsecutiveSpaces(raw)) return "Only one space is allowed at a time";
  if (containsHtmlTags(raw)) return "HTML tags are not allowed";
  if (containsEmoji(raw)) return "Emoji is not allowed";
  if (trimmed.length < PLANT_NAME_MIN_LENGTH) {
    return `Plant name must be at least ${PLANT_NAME_MIN_LENGTH} characters`;
  }
  if (trimmed.length > PLANT_NAME_MAX_LENGTH) {
    return `Plant name must be ${PLANT_NAME_MAX_LENGTH} characters or less`;
  }
  if (!PLANT_NAME_ALLOWED_REGEX.test(trimmed)) {
    return "Only letters, numbers, spaces, hyphen, and ampersand are allowed";
  }
  return undefined;
}

export function normalizePlantNameForSubmit(raw: string): string {
  return sanitizePlantNameInput(raw).trim();
}
