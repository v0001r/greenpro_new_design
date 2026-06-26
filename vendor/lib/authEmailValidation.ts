export const VENDOR_EMAIL_REQUIRED = "Email is required.";
export const VENDOR_EMAIL_TOO_LONG = "Email is too long.";
export const VENDOR_EMAIL_INVALID = "Enter valid email";
export const VENDOR_EMAIL_DOMAIN_ENDING =
  "Email domain must end with .com, .co, or .in only.";
export const VENDOR_EMAIL_SINGLE_TLD =
  "Use only one of .com, .co, or .in in the email address (do not combine them).";

const BASIC_EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_ENDINGS = new Set(["com", "co", "in"]);

/** Exact vendor email policy used across auth forms. */
export function getVendorLoginEmailFormatError(value: string): string | undefined {
  const t = String(value ?? "").trim();
  if (!t) return VENDOR_EMAIL_REQUIRED;
  if (t.length > 100) return VENDOR_EMAIL_TOO_LONG;
  if (t.includes("..")) return VENDOR_EMAIL_INVALID;

  if (!BASIC_EMAIL_SHAPE.test(t)) return VENDOR_EMAIL_INVALID;

  const at = t.indexOf("@");
  if (at <= 0 || at !== t.lastIndexOf("@")) return VENDOR_EMAIL_INVALID;

  const local = t.slice(0, at);
  const domainPart = t.slice(at + 1).toLowerCase();
  if (!local || !domainPart || /\s/.test(local) || /\s/.test(domainPart)) {
    return VENDOR_EMAIL_INVALID;
  }
  if (domainPart.startsWith(".") || domainPart.endsWith(".")) {
    return VENDOR_EMAIL_INVALID;
  }

  const labels = domainPart.split(".").filter((seg) => seg !== "");
  if (labels.length < 2) return VENDOR_EMAIL_INVALID;

  for (const label of labels) {
    if (!/^[a-z0-9-]+$/.test(label)) return VENDOR_EMAIL_INVALID;
    if (label.startsWith("-") || label.endsWith("-")) return VENDOR_EMAIL_INVALID;
  }

  const last = labels[labels.length - 1];
  const prev = labels[labels.length - 2];
  if (last === prev) return VENDOR_EMAIL_INVALID;
  if (last.length < 2) return VENDOR_EMAIL_INVALID;

  if (!ALLOWED_ENDINGS.has(last)) return VENDOR_EMAIL_DOMAIN_ENDING;

  const allowedCount = labels.filter((label) => ALLOWED_ENDINGS.has(label)).length;
  if (allowedCount !== 1) return VENDOR_EMAIL_SINGLE_TLD;

  return undefined;
}
