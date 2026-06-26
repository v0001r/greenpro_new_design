export const PLANT_ADDRESS_MIN_LENGTH = 3;
export const PLANT_ADDRESS_MAX_LENGTH = 100;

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

function collapseSpaces(value: string): string {
  return value.replace(/\u00a0/g, ' ').replace(/ {2,}/g, ' ');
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

/** Live input: strip HTML/script patterns, collapse repeated spaces, enforce max length. */
export function sanitizePlantAddressInput(raw: string): string {
  let value = String(raw).replace(/\r\n/g, ' ');
  value = value.replace(/<[^>]*>/g, '');
  for (const pattern of SCRIPT_INJECTION_PATTERNS) {
    value = value.replace(pattern, '');
  }
  value = collapseSpaces(value);
  if (value.length > PLANT_ADDRESS_MAX_LENGTH) {
    value = value.slice(0, PLANT_ADDRESS_MAX_LENGTH);
  }
  return value;
}

export function getPlantAddressValidationError(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return 'Plant address is required';
  if (trimmed.length < PLANT_ADDRESS_MIN_LENGTH) {
    return `Plant address must be at least ${PLANT_ADDRESS_MIN_LENGTH} characters`;
  }
  if (trimmed.length > PLANT_ADDRESS_MAX_LENGTH) {
    return `Plant address must be ${PLANT_ADDRESS_MAX_LENGTH} characters or less`;
  }
  if (containsHtmlTags(raw)) return 'HTML tags are not allowed';
  if (containsScriptInjection(raw)) return 'Script content is not allowed';
  if (hasConsecutiveSpaces(raw)) return 'Only one space is allowed at a time';
  return undefined;
}

/** Live typing: min/max length only (required and other rules run on submit). */
export function getPlantAddressLengthValidationError(raw: string): string | undefined {
  const sanitized = sanitizePlantAddressInput(raw);
  const trimmed = sanitized.trim();
  if (!trimmed) return undefined;
  if (trimmed.length < PLANT_ADDRESS_MIN_LENGTH) {
    return `Plant address must be at least ${PLANT_ADDRESS_MIN_LENGTH} characters`;
  }
  if (sanitized.length >= PLANT_ADDRESS_MAX_LENGTH) {
    return `Maximum ${PLANT_ADDRESS_MAX_LENGTH} characters are allowed.`;
  }
  return undefined;
}

export function normalizePlantAddressForSubmit(raw: string): string {
  return sanitizePlantAddressInput(raw).trim();
}
