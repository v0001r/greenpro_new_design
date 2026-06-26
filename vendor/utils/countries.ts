import { CountryCode, getCountries, getCountryCallingCode } from "libphonenumber-js";

export type Country = {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
};

const toFlagEmoji = (countryCode: string): string =>
  countryCode
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));

const displayNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames !== "undefined"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

export const countries: Country[] = getCountries()
  .map((code) => {
    const cc = code as CountryCode;
    return {
      code,
      name: displayNames?.of(code) || code,
      dialCode: `+${getCountryCallingCode(cc)}`,
      flag: toFlagEmoji(code),
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

