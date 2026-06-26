export const PRODUCT_NAME_MIN_LENGTH = 3;
export const PRODUCT_NAME_MAX_LENGTH = 75;
export const PRODUCT_NAME_ALLOWED_REGEX = /^[A-Za-z0-9&\- ]+$/;
export const PRODUCT_NAME_MAX_EXCEEDED_MSG =
  'Product Name should not exceed 75 characters';
export const PRODUCT_NAME_SPECIAL_CHARS_MSG = 'Special characters are not allowed';

const PRODUCT_NAME_ALLOWED_CHAR_REGEX = /[A-Za-z0-9&\- ]/;

const SCRIPT_INJECTION_PATTERNS = [
  /<script\b/i,
  /<\/script>/i,
  /javascript:/i,
  /vbscript:/i,
  /data:text\/html/i,
  /on\w+\s*=/i,
  /<\s*iframe\b/i,
  /<\s*object\b/i,
  /<\s*embed\b/i,
  /<\s*meta\b/i,
  /<\s*link\b/i,
  /<\s*style\b/i,
];

const SQL_KEYWORDS = [
  'select',
  'insert',
  'update',
  'delete',
  'drop',
  'union',
  'alter',
  'create',
  'truncate',
  'exec',
  'execute',
  'merge',
  'grant',
  'revoke',
  'where',
  'from',
  'having',
  'or',
  'and',
  'xor',
  'like',
  'into',
  'values',
  'table',
  'database',
  'schema',
  'procedure',
  'declare',
  'cast',
  'convert',
  'sleep',
  'benchmark',
  'information_schema',
];

function collapseSpaces(value: string): string {
  return value.replace(/\s{2,}/g, ' ');
}

export function hasConsecutiveSpaces(value: string): boolean {
  return /\s{2,}/.test(value);
}

export function containsHtmlTags(value: string): boolean {
  return /<[^>]*>/i.test(value);
}

export function containsScriptInjection(value: string): boolean {
  return SCRIPT_INJECTION_PATTERNS.some((pattern) => pattern.test(value));
}

export function containsEmoji(value: string): boolean {
  return /\p{Extended_Pictographic}/u.test(value);
}

export function sanitizeSqlKeywords(value: string): string {
  let out = value;
  for (const keyword of SQL_KEYWORDS) {
    const re = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    out = out.replace(re, ' ');
  }
  return collapseSpaces(out).trim();
}

/** Live input: allowed charset, no HTML/emoji, single spaces; optionally cap at max length. */
export function sanitizeProductNameInput(
  raw: string,
  options?: { enforceMaxLength?: boolean }
): string {
  const enforceMaxLength = options?.enforceMaxLength !== false;
  let value = String(raw).replace(/\u00a0/g, ' ');
  value = value.replace(/<[^>]*>/g, '');
  for (const pattern of SCRIPT_INJECTION_PATTERNS) {
    value = value.replace(pattern, '');
  }
  value = value.replace(/\p{Extended_Pictographic}/gu, '');
  value = value.replace(/[^A-Za-z0-9&\- ]/g, '');
  value = collapseSpaces(value);
  value = value.replace(/^ +/, '');
  if (enforceMaxLength && value.length > PRODUCT_NAME_MAX_LENGTH) {
    value = value.slice(0, PRODUCT_NAME_MAX_LENGTH);
  }
  return value;
}

export function getProductNameSpecialCharacterValidationError(
  raw: string
): string | undefined {
  if (!raw) return undefined;
  if (containsHtmlTags(raw) || containsEmoji(raw) || containsScriptInjection(raw)) {
    return PRODUCT_NAME_SPECIAL_CHARS_MSG;
  }

  for (const char of raw) {
    if (!PRODUCT_NAME_ALLOWED_CHAR_REGEX.test(char)) {
      return PRODUCT_NAME_SPECIAL_CHARS_MSG;
    }
  }

  return undefined;
}

export function getProductNameValidationError(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return 'Product name is required';
  if (raw !== trimmed) return 'Remove spaces from the start or end of the product name';
  if (hasConsecutiveSpaces(raw)) return 'Only one space is allowed at a time';
  if (containsHtmlTags(raw)) return 'HTML tags are not allowed';
  if (containsScriptInjection(raw)) return 'Script content is not allowed';
  if (containsEmoji(raw)) return 'Emoji is not allowed';

  const specialCharacterError = getProductNameSpecialCharacterValidationError(raw);
  if (specialCharacterError) return specialCharacterError;

  if (trimmed.length < PRODUCT_NAME_MIN_LENGTH) {
    return `Product name must be at least ${PRODUCT_NAME_MIN_LENGTH} characters`;
  }
  if (trimmed.length > PRODUCT_NAME_MAX_LENGTH || raw.length > PRODUCT_NAME_MAX_LENGTH) {
    return PRODUCT_NAME_MAX_EXCEEDED_MSG;
  }
  if (!PRODUCT_NAME_ALLOWED_REGEX.test(trimmed)) {
    return PRODUCT_NAME_SPECIAL_CHARS_MSG;
  }
  return undefined;
}

/** Live typing: min/max length and special characters (required/other rules run on submit). */
export function getProductNameLengthValidationError(raw: string): string | undefined {
  const specialCharacterError = getProductNameSpecialCharacterValidationError(raw);
  if (specialCharacterError) return specialCharacterError;

  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length < PRODUCT_NAME_MIN_LENGTH) {
    return `Product name must be at least ${PRODUCT_NAME_MIN_LENGTH} characters`;
  }
  if (raw.length > PRODUCT_NAME_MAX_LENGTH) {
    return PRODUCT_NAME_MAX_EXCEEDED_MSG;
  }
  return undefined;
}

export type ProductNameLiveInputResult = {
  value: string;
  error?: string;
};

/** Sanitize product name on change: cap at max length and return field-level errors. */
export function applyProductNameLiveInput(raw: string): ProductNameLiveInputResult {
  const specialCharacterError = getProductNameSpecialCharacterValidationError(raw);
  const uncapped = sanitizeProductNameInput(raw, { enforceMaxLength: false });
  const value = uncapped.slice(0, PRODUCT_NAME_MAX_LENGTH);

  if (specialCharacterError) {
    return { value, error: specialCharacterError };
  }
  if (uncapped.length > PRODUCT_NAME_MAX_LENGTH) {
    return { value, error: PRODUCT_NAME_MAX_EXCEEDED_MSG };
  }
  return { value, error: getProductNameLengthValidationError(value) };
}

export function normalizeProductNameForSubmit(raw: string): string {
  const sanitized = sanitizeProductNameInput(raw).trim();
  return sanitizeSqlKeywords(sanitized);
}
