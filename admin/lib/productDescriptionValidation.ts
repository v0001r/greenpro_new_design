export const PRODUCT_DESCRIPTION_MIN_LENGTH = 10;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 1000;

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

function collapseSpacesPreservingLineBreaks(value: string): string {
  return value
    .split("\n")
    .map((line) => line.replace(/\u00a0/g, " ").replace(/ {2,}/g, " ").replace(/\t+/g, " "))
    .join("\n");
}

export function containsHtmlTags(value: string): boolean {
  return /<[^>]*>/i.test(value);
}

export function containsScriptInjection(value: string): boolean {
  return SCRIPT_INJECTION_PATTERNS.some((pattern) => pattern.test(value));
}

export function hasConsecutiveSpaces(value: string): boolean {
  return / {2,}/.test(value);
}

/** Live input: strip HTML/script patterns, collapse repeated spaces, keep line breaks and emoji. */
export function sanitizeProductDescriptionInput(raw: string): string {
  let value = String(raw).replace(/\r\n/g, "\n");
  value = value.replace(/<[^>]*>/g, "");
  for (const pattern of SCRIPT_INJECTION_PATTERNS) {
    value = value.replace(pattern, "");
  }
  value = collapseSpacesPreservingLineBreaks(value);
  if (value.length > PRODUCT_DESCRIPTION_MAX_LENGTH) {
    value = value.slice(0, PRODUCT_DESCRIPTION_MAX_LENGTH);
  }
  return value;
}

export function getProductDescriptionValidationError(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return "Product description is required";
  if (trimmed.length < PRODUCT_DESCRIPTION_MIN_LENGTH) {
    return `Product description must be at least ${PRODUCT_DESCRIPTION_MIN_LENGTH} characters`;
  }
  if (trimmed.length > PRODUCT_DESCRIPTION_MAX_LENGTH) {
    return `Product description must be ${PRODUCT_DESCRIPTION_MAX_LENGTH} characters or less`;
  }
  if (containsHtmlTags(raw)) return "HTML tags are not allowed";
  if (containsScriptInjection(raw)) return "Script content is not allowed";
  if (hasConsecutiveSpaces(raw)) return "Only one space is allowed at a time";
  return undefined;
}

export function normalizeProductDescriptionForSubmit(raw: string): string {
  return sanitizeProductDescriptionInput(raw).trim();
}
