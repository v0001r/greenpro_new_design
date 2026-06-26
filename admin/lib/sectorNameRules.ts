/** Sector description (admin Add/Edit sector drawers). */
export const SECTOR_DESCRIPTION_MAX_LENGTH = 500;
export const SECTOR_DESCRIPTION_MAX_LEN_MSG = "Maximum 500 characters are allowed.";
/** Hard cap on the textarea: 501st character is blocked; at 501 typed chars the UI shows 501/500 + validation. */
export const SECTOR_DESCRIPTION_INPUT_MAX_LENGTH = SECTOR_DESCRIPTION_MAX_LENGTH + 1;

/** Trimmed name length (letters + words separated by a single space). */
export const SECTOR_NAME_MIN_LENGTH = 3;
export const SECTOR_NAME_MAX_LENGTH = 75;

const MIN_LEN_MSG = `Name must be at least ${SECTOR_NAME_MIN_LENGTH} characters.`;
export const SECTOR_NAME_MAX_LEN_MSG = `Name can have at most ${SECTOR_NAME_MAX_LENGTH} characters.`;
const MAX_LEN_MSG = SECTOR_NAME_MAX_LEN_MSG;

export const SECTOR_NAME_INLINE_ERRORS = {
  numbers: "Numbers are not allowed in name",
  letters: "Only letters are allowed in name",
  extraSpaces: "Only single space is allowed between words",
} as const;

export function sanitizeSectorNameInput(rawValue: string): {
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
  const hitMaxLength = collapsed.length > SECTOR_NAME_MAX_LENGTH;
  let value = collapsed;
  if (hitMaxLength) {
    value = value.slice(0, SECTOR_NAME_MAX_LENGTH);
  }
  return { value, hadNumbers, hadInvalidChars, hadExtraSpaces, hitMaxLength };
}

/** Inline validation while typing (value may have trailing spaces). */
export function getSectorNameLiveError(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/\d/.test(trimmed)) return SECTOR_NAME_INLINE_ERRORS.numbers;
  if (!/^[A-Za-z ]+$/.test(value)) return SECTOR_NAME_INLINE_ERRORS.letters;
  if (value.includes("  ")) return SECTOR_NAME_INLINE_ERRORS.extraSpaces;
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(trimmed)) {
    return "Use letters with single spaces between words only";
  }
  if (trimmed.length < SECTOR_NAME_MIN_LENGTH) return MIN_LEN_MSG;
  if (value.length >= SECTOR_NAME_MAX_LENGTH) return MAX_LEN_MSG;
  return "";
}

/**
 * Pattern validation for submit (`name` should already be trimmed).
 * Returns `null` if valid; otherwise an error message.
 */
export function getSectorNamePatternErrorForSubmit(name: string): string | null {
  if (!name) return "Sector name is required";
  if (name.length < SECTOR_NAME_MIN_LENGTH) return MIN_LEN_MSG;
  if (name.length > SECTOR_NAME_MAX_LENGTH) return MAX_LEN_MSG;
  if (/\d/.test(name)) return SECTOR_NAME_INLINE_ERRORS.numbers;
  if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(name)) {
    return "Use letters with single spaces between words only";
  }
  return null;
}
