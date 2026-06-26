/** 10-digit Indian mobile without country code (starts 6–9). */
export const INDIA_MOBILE_NATIONAL_REGEX = /^[6-9]\d{9}$/;

/** Strip non-digits, remove leading country code 91, keep up to 10 subscriber digits. */
export function indiaMobileNationalDigits(raw: string): string {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.startsWith("91")) d = d.slice(2);
  return d.slice(0, 10);
}

/** UI value: +91 plus up to 10 national digits. */
export function formatIndiaMobileDisplay(raw: string): string {
  return `+91${indiaMobileNationalDigits(raw)}`;
}
