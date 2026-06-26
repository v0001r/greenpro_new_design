/** Trimmed name length (letters + words separated by a single space). */
export const STANDARD_NAME_MIN_LENGTH = 3;
export const STANDARD_NAME_MAX_LENGTH = 75;

const MIN_LEN_MSG = `Name must be at least ${STANDARD_NAME_MIN_LENGTH} characters.`;
export const STANDARD_NAME_MAX_LEN_MSG = `Name can have at most ${STANDARD_NAME_MAX_LENGTH} characters.`;
const MAX_LEN_MSG = STANDARD_NAME_MAX_LEN_MSG;

export function sanitizeStandardNameInput(rawValue: string): {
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
  const hitMaxLength = collapsed.length > STANDARD_NAME_MAX_LENGTH;
  let value = collapsed;
  if (hitMaxLength) {
    value = value.slice(0, STANDARD_NAME_MAX_LENGTH);
  }
  return { value, hadNumbers, hadInvalidChars, hadExtraSpaces, hitMaxLength };
}

/** Inline validation while typing (value may have trailing spaces). */
export function getStandardNameLiveError(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/\d/.test(trimmed)) return "Numbers are not allowed in name";
  if (!/^[A-Za-z ]+$/.test(value)) return "Only letters are allowed in name";
  if (value.includes("  ")) return "Only single space is allowed between words";
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(trimmed)) {
    return "Use letters with single spaces between words only";
  }
  if (trimmed.length < STANDARD_NAME_MIN_LENGTH) return MIN_LEN_MSG;
  if (value.length >= STANDARD_NAME_MAX_LENGTH) return MAX_LEN_MSG;
  return "";
}

/**
 * Pattern validation for submit (`name` should already be trimmed).
 * Returns `null` if valid; otherwise an error message.
 */
export function getStandardNamePatternErrorForSubmit(name: string): string | null {
  if (!name) return "Name is required";
  if (name.length < STANDARD_NAME_MIN_LENGTH) return MIN_LEN_MSG;
  if (name.length > STANDARD_NAME_MAX_LENGTH) return MAX_LEN_MSG;
  if (/\d/.test(name)) return "Numbers are not allowed in name";
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(name)) {
    return "Use letters with single spaces between words only";
  }
  return null;
}
