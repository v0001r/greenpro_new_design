export const PRODUCT_NAME_MIN_LENGTH = 3;
export const PRODUCT_NAME_MAX_LENGTH = 75;
export const PRODUCT_NAME_ALLOWED_REGEX = /^[A-Za-z0-9&\- ]+$/;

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
  "select",
  "insert",
  "update",
  "delete",
  "drop",
  "union",
  "alter",
  "create",
  "truncate",
  "exec",
  "execute",
  "merge",
  "grant",
  "revoke",
  "where",
  "from",
  "having",
  "or",
  "and",
  "xor",
  "like",
  "into",
  "values",
  "table",
  "database",
  "schema",
  "procedure",
  "declare",
  "cast",
  "convert",
  "sleep",
  "benchmark",
  "information_schema",
];

function collapseSpaces(value: string): string {
  return value.replace(/\s{2,}/g, " ");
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
    const re = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    out = out.replace(re, " ");
  }
  return collapseSpaces(out).trim();
}

/** Live input: allowed charset, no HTML/emoji, single spaces, max length. */
export function sanitizeProductNameInput(raw: string): string {
  let value = String(raw).replace(/\u00a0/g, " ");
  value = value.replace(/<[^>]*>/g, "");
  for (const pattern of SCRIPT_INJECTION_PATTERNS) {
    value = value.replace(pattern, "");
  }
  value = value.replace(/\p{Extended_Pictographic}/gu, "");
  value = value.replace(/[^A-Za-z0-9&\- ]/g, "");
  value = collapseSpaces(value);
  value = value.replace(/^ +/, "");
  if (value.length > PRODUCT_NAME_MAX_LENGTH) {
    value = value.slice(0, PRODUCT_NAME_MAX_LENGTH);
  }
  return value;
}

function getDisallowedProductNameCharacterError(raw: string): string | undefined {
  if (containsHtmlTags(raw) || containsEmoji(raw)) {
    return undefined;
  }

  for (const char of raw) {
    if (!PRODUCT_NAME_ALLOWED_REGEX.test(char)) {
      return `${char} is not allowed`;
    }
  }

  return undefined;
}

export function getProductNameValidationError(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return "Product name is required";
  if (raw !== trimmed) return "Remove spaces from the start or end of the product name";
  if (hasConsecutiveSpaces(raw)) return "Only one space is allowed at a time";
  if (containsHtmlTags(raw)) return "HTML tags are not allowed";
  if (containsScriptInjection(raw)) return "Script content is not allowed";
  if (containsEmoji(raw)) return "Emoji is not allowed";

  const disallowedCharacterError = getDisallowedProductNameCharacterError(raw);
  if (disallowedCharacterError) return disallowedCharacterError;

  if (trimmed.length < PRODUCT_NAME_MIN_LENGTH) {
    return `Product name must be at least ${PRODUCT_NAME_MIN_LENGTH} characters`;
  }
  if (trimmed.length > PRODUCT_NAME_MAX_LENGTH) {
    return `Product name must be ${PRODUCT_NAME_MAX_LENGTH} characters or less`;
  }
  if (!PRODUCT_NAME_ALLOWED_REGEX.test(trimmed)) {
    return "Only letters, numbers, spaces, hyphen, and ampersand are allowed";
  }
  return undefined;
}

export function normalizeProductNameForSubmit(raw: string): string {
  const sanitized = sanitizeProductNameInput(raw).trim();
  return sanitizeSqlKeywords(sanitized);
}
