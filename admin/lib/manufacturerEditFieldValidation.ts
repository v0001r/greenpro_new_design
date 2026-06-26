import { validatePhone, type PhoneFieldState } from "@/lib/phoneValidation";

/** Verified manufacturer: `GPGP-001` (GP + two letters + hyphen + three digits). */
const GP_NEW_PREFIX = /^GP[A-Z]{2}-\d{3}$/;
/** Legacy: `GPSC-312` (3–5 letters + hyphen + three digits). */
const GP_LEGACY_PREFIX = /^[A-Z]{3,5}-\d{3}$/;

/** Full GP internal ID for verified edits (new or legacy). */
export function isVerifiedManufacturerGpInternalId(value: string): boolean {
  const t = value.trim().toUpperCase();
  if (!t) return false;
  return GP_NEW_PREFIX.test(t) || GP_LEGACY_PREFIX.test(t);
}

/**
 * Verified GP ID input: letters only before hyphen; if prefix starts with `GP`, max 4 letters before `-`;
 * otherwise up to 5 letters; then `-` and up to 3 digits.
 */
export function filterVerifiedGpInternalIdInput(raw: string): string {
  const upper = raw.toUpperCase();
  let out = "";
  let afterDash = false;
  let digitsAfter = 0;
  for (const ch of upper) {
    if (!afterDash) {
      if (ch === "-" && out.length >= 3 && !out.includes("-")) {
        out += "-";
        afterDash = true;
      } else if (/[A-Z]/.test(ch) && !out.includes("-")) {
        if (out.length >= 5) continue;
        if (out.startsWith("GP") && out.length >= 4) continue;
        out += ch;
      }
    } else if (/\d/.test(ch) && digitsAfter < 3) {
      out += ch;
      digitsAfter++;
    }
  }
  return out;
}

export function validateVerifiedGpInternalIdOnChange(value: string): string | undefined {
  const t = value.trim();
  if (!t) return undefined;
  if (!t.includes("-")) {
    return "Use a hyphen before the three digits (e.g. GPGP-001 or GPSC-312).";
  }
  if (!isVerifiedManufacturerGpInternalId(t)) {
    return "Use new format GPGP-001 (GP + two letters + three digits) or legacy GPSC-312 (3–5 letters + three digits).";
  }
  return undefined;
}

/** Verified optional initial: exactly two letters A–Z when provided. */
export function sanitizeVerifiedTwoLetterInitial(value: string): string {
  return value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2);
}

export function validateVerifiedManufacturerInitialOnChange(
  rawValue: string,
  sanitized: string
): string | undefined {
  if (/\s/.test(rawValue)) return "Spaces are not allowed";
  if (/[0-9]/.test(rawValue)) return "Numbers are not allowed";
  if (/[^A-Za-z]/.test(rawValue)) return "Special characters are not allowed";
  if (rawValue.length > 2) return "Must be exactly 2 letters";
  if (sanitized.length === 1) return "Must be exactly 2 letters";
  return undefined;
}

const GP_INTERNAL_ID_FULL = /^[A-Z0-9]{4}-\d{3}$/;

export const MANUFACTURER_VENDOR_NAME_MIN_LENGTH = 3;
export const MANUFACTURER_VENDOR_NAME_MAX_LENGTH = 75;
export const MANUFACTURER_VENDOR_NAME_MIN_MSG = "Minimum 3 characters are required.";
export const MANUFACTURER_VENDOR_NAME_MAX_MSG = "Maximum 75 characters are allowed.";

/** Manufacturer / vendor display name: letters and single spaces, max 75. */
export function sanitizeLetterNameField(value: string): string {
  let s = value.replace(/[^A-Za-z ]/g, "");
  s = s.replace(/\s+/g, " ");
  if (s.length > MANUFACTURER_VENDOR_NAME_MAX_LENGTH) {
    s = s.slice(0, MANUFACTURER_VENDOR_NAME_MAX_LENGTH);
  }
  return s;
}

/** Inline min/max validation while typing (not on blur/submit toasts). */
export function getManufacturerVendorNameLiveError(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length < MANUFACTURER_VENDOR_NAME_MIN_LENGTH) {
    return MANUFACTURER_VENDOR_NAME_MIN_MSG;
  }
  if (value.length >= MANUFACTURER_VENDOR_NAME_MAX_LENGTH) {
    return MANUFACTURER_VENDOR_NAME_MAX_MSG;
  }
  return undefined;
}

/** @deprecated Use `getManufacturerVendorNameLiveError` */
export function validateLetterNameFieldOnChange(value: string): string | undefined {
  return getManufacturerVendorNameLiveError(value);
}

/** Edit manufacturer: vendor name required; min/max messages while typing (onChange only in UI). */
export function getVendorNameOnChangeError(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Vendor name is required";
  if (trimmed.length < MANUFACTURER_VENDOR_NAME_MIN_LENGTH) {
    return MANUFACTURER_VENDOR_NAME_MIN_MSG;
  }
  if (value.length >= MANUFACTURER_VENDOR_NAME_MAX_LENGTH) {
    return MANUFACTURER_VENDOR_NAME_MAX_MSG;
  }
  return undefined;
}

export function getManufacturerNameSubmitError(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Manufacturer name is required";
  if (trimmed.length < MANUFACTURER_VENDOR_NAME_MIN_LENGTH) {
    return MANUFACTURER_VENDOR_NAME_MIN_MSG;
  }
  if (value.length > MANUFACTURER_VENDOR_NAME_MAX_LENGTH) {
    return MANUFACTURER_VENDOR_NAME_MAX_MSG;
  }
  return undefined;
}

/** Vendor name is required; same min/max rules as manufacturer display name. */
export function getVendorNameSubmitError(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Vendor name is required";
  if (trimmed.length < MANUFACTURER_VENDOR_NAME_MIN_LENGTH) {
    return MANUFACTURER_VENDOR_NAME_MIN_MSG;
  }
  if (value.length > MANUFACTURER_VENDOR_NAME_MAX_LENGTH) {
    return MANUFACTURER_VENDOR_NAME_MAX_MSG;
  }
  return undefined;
}

/** Initial: A–Z only, max 10 (caller may pass raw before slice for length check). */
export function sanitizeManufacturerInitial(value: string): string {
  return value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 10);
}

export function validateManufacturerInitialOnChange(
  rawValue: string,
  sanitized: string
): string | undefined {
  if (/\s/.test(rawValue)) return "Spaces are not allowed";
  if (/[0-9]/.test(rawValue)) return "Numbers are not allowed";
  if (/[^A-Za-z]/.test(rawValue)) return "Special characters are not allowed";
  if (rawValue.length > 10) return "Maximum 10 characters are allowed";
  if (sanitized.length > 0 && sanitized.length < 2) return "Minimum 2 characters are required";
  return undefined;
}

/** GP internal ID: 4 alphanumeric, hyphen, exactly 3 digits; input capped at 8 chars. */
export function filterGpInternalIdInput(raw: string): string {
  const upper = raw.toUpperCase();
  let out = "";
  let afterDash = false;
  let digitsAfter = 0;
  for (const ch of upper) {
    if (!afterDash) {
      if (ch === "-" && out.length >= 1 && out.length <= 4 && !out.includes("-")) {
        out += "-";
        afterDash = true;
      } else if (/[A-Z0-9]/.test(ch) && out.length < 4 && !out.includes("-")) {
        out += ch;
      }
    } else if (/\d/.test(ch) && digitsAfter < 3) {
      out += ch;
      digitsAfter++;
    }
  }
  return out;
}

export function validateGpInternalIdOnChange(value: string): string | undefined {
  const t = value.trim();
  if (!t) return undefined;
  if (t.length < 8) return "GP internal ID must be complete (format like GPSC-312).";
  if (!GP_INTERNAL_ID_FULL.test(t)) return "Format must be like GPSC-312";
  return undefined;
}

export function validateVendorPhoneOnChange(
  countryDial: string,
  nationalDigits: string
): string | undefined {
  const digits = nationalDigits.replace(/\D/g, "").slice(0, 10);
  if (!digits) return undefined;
  if (countryDial === "+91") {
    if (!/^[6-9]/.test(digits)) return "Phone number must start with 6, 7, 8, or 9";
    if (digits.length < 10) return "Phone numbers must have 10 digits";
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
    }
    return undefined;
  }
  const state: PhoneFieldState = { countryCode: countryDial, number: nationalDigits.replace(/\D/g, "") };
  const err = validatePhone(state, false, "Phone number");
  return err ? "Invalid phone number for selected country code." : undefined;
}

export function validateVendorPhoneSubmit(countryDial: string, nationalDigits: string): string | null {
  const digits = nationalDigits.replace(/\D/g, "");
  if (!digits) return "Phone number is required";
  if (countryDial === "+91") {
    const d = digits.slice(0, 10);
    if (!/^[6-9]/.test(d)) return "Phone number must start with 6, 7, 8, or 9";
    if (d.length < 10) return "Phone numbers must have 10 digits";
    if (!/^[6-9]\d{9}$/.test(d)) {
      return "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
    }
    return null;
  }
  return validatePhone({ countryCode: countryDial, number: digits }, true, "Phone number");
}
