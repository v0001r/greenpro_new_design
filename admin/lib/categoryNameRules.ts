/** Trimmed name length (letters + words separated by a single space). */
export const CATEGORY_NAME_MIN_LENGTH = 3;
export const CATEGORY_NAME_MAX_LENGTH = 75;

const MIN_LEN_MSG = `Category name must be at least ${CATEGORY_NAME_MIN_LENGTH} characters.`;
export const CATEGORY_NAME_MAX_LEN_MSG = `Maximum ${CATEGORY_NAME_MAX_LENGTH} characters are allowed.`;
const MAX_LEN_MSG = CATEGORY_NAME_MAX_LEN_MSG;

export function sanitizeCategoryNameInput(rawValue: string): {
  value: string;
  hadNumbers: boolean;
  hadInvalidChars: boolean;
  hadExtraSpaces: boolean;
  hitMaxLength: boolean;
} {
  const withoutNumbers = rawValue.replace(/\d/g, "");
  const hadNumbers = withoutNumbers !== rawValue;
  const lettersAndSpacesOnly = withoutNumbers.replace(/[^A-Za-z ]/g, "");
  const hadInvalidChars = lettersAndSpacesOnly !== withoutNumbers;
  const collapsed = lettersAndSpacesOnly.replace(/ {2,}/g, " ").replace(/^ +/, "");
  const hadExtraSpaces = collapsed !== lettersAndSpacesOnly;
  const hitMaxLength = collapsed.length > CATEGORY_NAME_MAX_LENGTH;
  let value = collapsed;
  if (hitMaxLength) {
    value = value.slice(0, CATEGORY_NAME_MAX_LENGTH);
  }
  return { value, hadNumbers, hadInvalidChars, hadExtraSpaces, hitMaxLength };
}

/** Inline validation while typing (value may have trailing spaces). */
export function getCategoryNameLiveError(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.length < CATEGORY_NAME_MIN_LENGTH) return MIN_LEN_MSG;
  if (/\d/.test(trimmed)) return "Numbers are not allowed in category name";
  if (!/^[A-Za-z ]+$/.test(value)) return "Only letters are allowed (no numbers or special characters)";
  if (value.includes("  ")) return "Only one space at a time between words";
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(trimmed)) {
    return "Use letters with a single space between words only";
  }
  if (value.length >= CATEGORY_NAME_MAX_LENGTH) return MAX_LEN_MSG;
  return "";
}

/**
 * Pattern validation for submit (`name` should already be trimmed).
 * Returns `null` if valid; otherwise an error message.
 */
export function getCategoryNamePatternErrorForSubmit(name: string): string | null {
  if (name.length < CATEGORY_NAME_MIN_LENGTH) return MIN_LEN_MSG;
  if (/\d/.test(name)) return "Numbers are not allowed in category name";
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(name)) {
    return "Use letters with a single space between words only (no numbers or special characters)";
  }
  if (name.length > CATEGORY_NAME_MAX_LENGTH) return MAX_LEN_MSG;
  return null;
}
