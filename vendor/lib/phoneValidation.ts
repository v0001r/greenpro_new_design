import { CountryCode, parsePhoneNumberFromString } from "libphonenumber-js";
import { countries } from "@/utils/countries";

/**
 * Split a stored contact phone (e.g. from GET profile) into dial code + national digits
 * for {@link CountryCodeSelector} + digit-only input (default India +91).
 */
export function splitStoredContactPhone(raw: string): { dialCode: string; nationalDigits: string } {
  const t = String(raw ?? "").trim();
  if (!t) return { dialCode: "+91", nationalDigits: "" };

  const parsed = parsePhoneNumberFromString(t);
  if (parsed?.countryCallingCode) {
    const dial = `+${parsed.countryCallingCode}`;
    const national = String(parsed.nationalNumber ?? "").replace(/\D/g, "");
    return { dialCode: dial, nationalDigits: national };
  }

  if (t.startsWith("+")) {
    const sorted = [...countries].sort((a, b) => b.dialCode.length - a.dialCode.length);
    for (const c of sorted) {
      if (t.startsWith(c.dialCode)) {
        const rest = t.slice(c.dialCode.length).replace(/\D/g, "");
        return { dialCode: c.dialCode, nationalDigits: rest };
      }
    }
  }

  const digits = t.replace(/\D/g, "");
  if (digits.length >= 12 && digits.startsWith("91")) {
    return { dialCode: "+91", nationalDigits: digits.slice(2, 12) };
  }
  return { dialCode: "+91", nationalDigits: digits.slice(0, 15) };
}

export function validatePhoneNumber(phone: string, countryCode: CountryCode): boolean {
  try {
    const phoneNumber = parsePhoneNumberFromString(phone, {
      defaultCountry: countryCode,
    });
    return phoneNumber ? phoneNumber.isValid() : false;
  } catch {
    return false;
  }
}

export const validatePhoneUtil = validatePhoneNumber;

export function isNanpDialCode(dialCode: string): boolean {
  return dialCode === "+1";
}

export const NANP_NATIONAL_DIGIT_COUNT = 10;

export type IndiaNationalMobileOnChangeMessages = {
  empty: string;
  prefix: string;
  /** Legacy key — used as fallback when `invalid` is omitted (10 digits but not a valid Indian mobile). */
  tenDigits: string;
  /** While 1–9 digits after a valid first digit; if omitted, no error until length reaches 10. */
  incomplete?: string;
  /** When exactly 10 digits are present but not a valid Indian mobile pattern; defaults to `tenDigits`. */
  invalid?: string;
};

/**
 * India (+91) national digits while typing.
 * - Truncates to 10 digits so RHF can briefly hold 11+ chars without a false "10 digits" error.
 * - Optional `incomplete` keeps a gentle prompt until 10 digits are entered.
 */
export function validateIndiaNationalMobileOnChange(
  rawDigits: string,
  messages: IndiaNationalMobileOnChangeMessages
): true | string {
  const digits = String(rawDigits ?? "")
    .replace(/\D/g, "")
    .slice(0, 10);
  if (!digits) return messages.empty;
  if (digits.length >= 1 && !/^[6-9]/.test(digits)) return messages.prefix;
  if (digits.length < 10) {
    return messages.incomplete ?? true;
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return messages.invalid ?? messages.tenDigits;
  }
  return true;
}

/** Display format for US/Canada national numbers, e.g. (437) 684-8686 */
export function formatNanpNationalDisplay(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, NANP_NATIONAL_DIGIT_COUNT);
  if (d.length === 0) return "";
  if (d.length <= 3) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

const DIAL_TO_COUNTRY: Record<string, CountryCode> = {
  "+91": "IN",
  "+44": "GB",
  "+971": "AE",
  "+61": "AU",
  "+49": "DE",
  "+33": "FR",
  "+65": "SG",
  "+81": "JP",
};

export function dialCodeToCountryCode(dialCode: string): CountryCode | null {
  if (DIAL_TO_COUNTRY[dialCode]) return DIAL_TO_COUNTRY[dialCode];
  const match = countries.find((country) => country.dialCode === dialCode);
  return (match?.code as CountryCode | undefined) ?? null;
}

export type PhoneFieldState = {
  countryCode: string;
  number: string;
};

export const validatePhone = (
  p: PhoneFieldState,
  required: boolean,
  label = "Phone number",
  regionCode?: CountryCode | null
): string | null => {
  const digits = (p.number || "").replaceAll(/\D/g, "");
  if (!digits) return required ? `${label} is required` : null;

  const country =
    regionCode ??
    (isNanpDialCode(p.countryCode) ? null : dialCodeToCountryCode(p.countryCode));
  if (!country) return "Invalid country code";

  if (isNanpDialCode(p.countryCode) && digits.length !== NANP_NATIONAL_DIGIT_COUNT) {
    return `Invalid ${label.toLowerCase()} for selected country`;
  }

  const ok = validatePhoneUtil(digits, country);
  return ok ? null : `Invalid ${label.toLowerCase()} for selected country`;
};

