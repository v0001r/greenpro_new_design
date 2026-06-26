/**
 * Indian GSTIN: first two digits are the state code (GST).
 * Used to ensure the GST number on record matches the billing state from the profile.
 */

/** Normalize GSTIN: strip spaces/punctuation, uppercase alphanumerics only. */
export function normalizeIndianGstin(raw: string): string {
  return String(raw ?? '')
    .replace(/\s/g, '')
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '');
}

/** Two-digit GST state code from GSTIN, or null if not parseable. */
export function gstinStateCodeFromGstin(gstin: string): string | null {
  const n = normalizeIndianGstin(gstin);
  if (n.length < 2) return null;
  const a = n.slice(0, 2);
  return /^\d{2}$/.test(a) ? a : null;
}

/** Lowercase state / UT names → GST state code (two digits). */
const GST_STATE_NAME_TO_CODE: Record<string, string> = {
  'jammu and kashmir': '01',
  'himachal pradesh': '02',
  punjab: '03',
  chandigarh: '04',
  uttarakhand: '05',
  haryana: '06',
  delhi: '07',
  rajasthan: '08',
  'uttar pradesh': '09',
  bihar: '10',
  sikkim: '11',
  'arunachal pradesh': '12',
  nagaland: '13',
  manipur: '14',
  mizoram: '15',
  tripura: '16',
  meghalaya: '17',
  assam: '18',
  'west bengal': '19',
  jharkhand: '20',
  odisha: '21',
  orissa: '21',
  chhattisgarh: '22',
  'madhya pradesh': '23',
  gujarat: '24',
  'daman and diu': '25',
  'dadra and nagar haveli': '26',
  'dadra and nagar haveli and daman and diu': '26',
  maharashtra: '27',
  'andhra pradesh': '37',
  karnataka: '29',
  goa: '30',
  lakshadweep: '31',
  kerala: '32',
  'tamil nadu': '33',
  puducherry: '34',
  pondicherry: '34',
  'andaman and nicobar islands': '35',
  'andaman and nicobar': '35',
  telangana: '36',
  ladakh: '38',
};

/**
 * Resolve billing location string from API (numeric code, "27", "27 - Maharashtra", or state name) to GST state code.
 */
export function resolveBillingLocationToGstStateCode(raw: string): string | null {
  const t = String(raw ?? '').trim();
  if (!t) return null;

  const leading = t.match(/^(\d{1,2})\b/);
  if (leading) {
    const n = parseInt(leading[1], 10);
    if (n >= 1 && n <= 38) return n.toString().padStart(2, '0');
  }

  const onlyDigits = t.replace(/\D/g, '');
  if (onlyDigits.length >= 2) {
    const code = onlyDigits.slice(0, 2);
    const n = parseInt(code, 10);
    if (n >= 1 && n <= 38) return code;
  }

  const key = t
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/&/g, 'and')
    .replace(/^the\s+/i, '')
    .trim();
  return GST_STATE_NAME_TO_CODE[key] ?? null;
}

/**
 * When profile has both a GST number and a billing state, ensure GSTIN state code matches billing.
 * Returns a user-facing error message, or null when OK / nothing to validate.
 */
export function getGstCertificateBillingMismatchMessage(
  gstNumberOnRecord: string,
  billingStateRaw: string
): string | null {
  const gstState = gstinStateCodeFromGstin(gstNumberOnRecord);
  const billState = resolveBillingLocationToGstStateCode(billingStateRaw);
  if (!gstState || !billState) return null;
  if (gstState === billState) return null;
  return 'Only one GST document is allowed; it must match your billing location. The GST number on record does not match the billing state.';
}
