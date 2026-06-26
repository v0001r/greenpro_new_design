/** Parse/display helpers for Energy Consumption numeric cells (legacy: plain decimal text, not octal). */

function toInputString(value: unknown): string {
  if (value == null) return '';
  return typeof value === 'string' ? value : String(value);
}

/**
 * Sanitize decimal text while typing:
 * - no leading zeros (00, 01 → 0, 1)
 * - max 2 decimal places
 * - allows in-progress values like "12." or "0."
 */
export function sanitizeEcdNumericInput(value: unknown): string {
  let cleaned = toInputString(value).replace(/,/g, '').replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx !== -1) {
    cleaned = cleaned.slice(0, dotIdx + 1) + cleaned.slice(dotIdx + 1).replace(/\./g, '');
  }
  if (cleaned === '') return '';

  const hasTrailingDot = cleaned.endsWith('.');
  const [intPart = '', decPart] = cleaned.split('.');
  const dec = decPart !== undefined ? decPart.slice(0, 2) : undefined;

  let intNorm: string;
  if (intPart === '') {
    intNorm = '';
  } else if (/^0+$/.test(intPart)) {
    intNorm = '0';
  } else if (intPart.startsWith('0')) {
    intNorm = intPart.replace(/^0+/, '');
  } else {
    intNorm = intPart;
  }

  if (dec !== undefined) {
    if (hasTrailingDot && dec === '') return `${intNorm}.`;
    return `${intNorm}.${dec}`;
  }
  return intNorm;
}

/** Completed values only — rejects leading-zero forms like 00 / 01 and >2 decimal places. */
export function isValidEcdNumericInput(v: string): boolean {
  const value = sanitizeEcdNumericInput(v.trim());
  if (!value || value === '.') return false;
  return /^(0|[1-9]\d*)(\.\d{1,2})?$/.test(value);
}

/** Parse user text — always base-10 (avoids `Number('08')` / leading-zero issues with number inputs). */
export function parseEcdNumericInput(value: unknown): number {
  const raw = sanitizeEcdNumericInput(toInputString(value).trim());
  if (raw === '' || raw === '.') return 0;
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : 0;
}

/** Like {@link parseEcdNumericInput} but empty input → `undefined` so the UI can show a blank cell while still storing explicit `0`. */
export function parseOptionalEcdNumericInput(value: unknown): number | undefined {
  const raw = sanitizeEcdNumericInput(toInputString(value).trim());
  if (raw === '' || raw === '.') return undefined;
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : undefined;
}

export function formatEcdNumericDisplay(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}
