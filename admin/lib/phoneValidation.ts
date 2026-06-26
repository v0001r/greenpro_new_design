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

const DIAL_TO_COUNTRY: Record<string, CountryCode> = {
  "+91": "IN",
  "+1": "US",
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
  label = "Phone number"
): string | null => {
  const digits = (p.number || "").replaceAll(/\D/g, "");
  if (!digits) return required ? `${label} is required` : null;
  const country = dialCodeToCountryCode(p.countryCode);
  if (!country) return "Invalid country code";
  const ok = validatePhoneUtil(digits, country);
  return ok ? null : `Invalid ${label.toLowerCase()} for selected country`;
};
