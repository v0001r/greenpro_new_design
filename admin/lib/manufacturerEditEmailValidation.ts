import axios from "axios";

export const MANUFACTURER_VENDOR_EMAIL_REQUIRED = "Email is required.";
export const MANUFACTURER_VENDOR_EMAIL_TOO_LONG = "Email is too long.";
export const MANUFACTURER_VENDOR_EMAIL_INVALID = "Enter a valid email address.";
export const MANUFACTURER_VENDOR_EMAIL_DOMAIN_ENDING =
  "Email domain must end with .com, .co, or .in only.";
export const MANUFACTURER_VENDOR_EMAIL_SINGLE_TLD =
  "Use only one of .com, .co, or .in in the email address (do not combine them).";
export const MANUFACTURER_VENDOR_EMAIL_ALREADY_EXISTS =
  "This email id is already registered";
export const MANUFACTURER_VENDOR_PHONE_ALREADY_EXISTS = "Phone number already exists";

function mentionsVendorEmail(message: string): boolean {
  return /\b(email|e-mail)\b/i.test(message) || /vendor\s*email/i.test(message);
}

function isDuplicateVendorPhoneMessage(message: string): boolean {
  const lower = message.toLowerCase();
  if (!lower.trim()) return false;
  if (/(phone|mobile)(\s+number)?\s+already\s+exists/i.test(message)) return true;
  if (/\bphone\s+number\b/.test(lower) && /\balready\s+exists\b/.test(lower)) return true;
  if (/\b(phone|mobile|contact)\b/.test(lower) && /\balready\s+(registered|exists?|in\s+use|taken)/i.test(lower)) {
    return true;
  }
  if (/duplicate/i.test(lower) && /\b(phone|mobile|contact)\b/.test(lower)) return true;
  if (/\b(phone|mobile|contact)\b/.test(lower) && /(exists?|registered|in\s+use|taken)/i.test(lower)) {
    return true;
  }
  return false;
}

function isDuplicateVendorEmailMessage(message: string): boolean {
  if (isDuplicateVendorPhoneMessage(message)) return false;
  const lower = message.toLowerCase();
  if (!lower.trim()) return false;
  if (/email\s+id/i.test(lower) && /already\s+(registered|exists?)/i.test(lower)) return true;
  if (!mentionsVendorEmail(message)) return false;
  if (/already\s+(registered|exists?|in\s+use|taken)/i.test(lower)) return true;
  if (/duplicate/i.test(lower)) return true;
  if (/(exists?|registered|in\s+use|taken)/i.test(lower)) return true;
  return false;
}

function collectApiErrorMessages(data: unknown): string[] {
  const messages: string[] = [];
  if (data == null || typeof data !== "object" || Array.isArray(data)) return messages;
  const o = data as Record<string, unknown>;
  const m = o.message;
  if (typeof m === "string" && m.trim()) {
    messages.push(m.trim());
  } else if (Array.isArray(m)) {
    for (const item of m) {
      const s = String(item ?? "").trim();
      if (s) messages.push(s);
    }
  }
  const nested = o.errors;
  if (nested != null && typeof nested === "object" && !Array.isArray(nested)) {
    for (const value of Object.values(nested as Record<string, unknown>)) {
      if (typeof value === "string" && value.trim()) messages.push(value.trim());
      if (Array.isArray(value)) {
        for (const item of value) {
          const s = String(item ?? "").trim();
          if (s) messages.push(s);
        }
      }
    }
  }
  return messages;
}

export type ManufacturerVendorFieldApiErrors = {
  vendorEmail?: string;
  vendorPhone?: string;
};

/** APIs sometimes join multiple errors in one string, e.g. "phone…; email…". */
function expandMessageSegments(messages: string[]): string[] {
  const out: string[] = [];
  for (const msg of messages) {
    const trimmed = String(msg ?? "").trim();
    if (!trimmed) continue;
    const parts = trimmed.split(";").map((s) => s.trim()).filter((s) => s.length > 0);
    out.push(...parts);
  }
  return out;
}

function applyDuplicateDetectionFromSegments(
  segments: string[],
  target: ManufacturerVendorFieldApiErrors
): void {
  for (const msg of segments) {
    if (!target.vendorPhone && isDuplicateVendorPhoneMessage(msg)) {
      target.vendorPhone = phoneDuplicateDisplayMessage(msg);
    }
    if (!target.vendorEmail && isDuplicateVendorEmailMessage(msg)) {
      target.vendorEmail = emailDuplicateDisplayMessage(msg);
    }
  }
}

function phoneDuplicateDisplayMessage(message: string): string {
  const t = message.trim();
  return t || MANUFACTURER_VENDOR_PHONE_ALREADY_EXISTS;
}

function emailDuplicateDisplayMessage(message: string): string {
  const t = message.trim();
  return t || MANUFACTURER_VENDOR_EMAIL_ALREADY_EXISTS;
}

/** Map API update errors to vendor email + phone field messages (both can be set). */
export function getManufacturerVendorFieldErrorsFromApi(
  err: unknown
): ManufacturerVendorFieldApiErrors {
  const out: ManufacturerVendorFieldApiErrors = {};

  const applyFromMessages = (messages: string[]) => {
    applyDuplicateDetectionFromSegments(expandMessageSegments(messages), out);
  };

  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    for (const raw of fieldStringsFromPayload(data, ["vendor_phone", "vendorPhone", "phone", "mobile"])) {
      applyDuplicateDetectionFromSegments(expandMessageSegments([raw]), out);
    }
    for (const raw of fieldStringsFromPayload(data, ["vendor_email", "vendorEmail", "email"])) {
      applyDuplicateDetectionFromSegments(expandMessageSegments([raw]), out);
    }
    applyFromMessages(collectApiErrorMessages(data));
    return out;
  }

  if (err instanceof Error) {
    applyFromMessages([err.message]);
  }
  return out;
}

function fieldStringsFromPayload(
  data: unknown,
  keys: readonly string[]
): string[] {
  if (data == null || typeof data !== "object" || Array.isArray(data)) return [];
  const o = data as Record<string, unknown>;
  const out: string[] = [];
  for (const key of keys) {
    const raw = o[key];
    if (typeof raw === "string" && raw.trim()) out.push(raw.trim());
    if (Array.isArray(raw)) {
      for (const item of raw) {
        const s = String(item ?? "").trim();
        if (s) out.push(s);
      }
    }
  }
  return out;
}

/** Map API update/check errors to the vendor email field message (no toast). */
export function getManufacturerVendorEmailErrorFromApi(err: unknown): string | undefined {
  return getManufacturerVendorFieldErrorsFromApi(err).vendorEmail;
}

/** Map API update errors to the vendor phone field message (no toast). */
export function getManufacturerVendorPhoneErrorFromApi(err: unknown): string | undefined {
  return getManufacturerVendorFieldErrorsFromApi(err).vendorPhone;
}

const BASIC_EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_ENDINGS = new Set(["com", "co", "in"]);

/** Admin edit-manufacturer vendor email policy (trimmed input). */
export function getManufacturerVendorEmailFormatError(value: string): string | undefined {
  const t = String(value ?? "").trim();
  if (!t) return MANUFACTURER_VENDOR_EMAIL_REQUIRED;
  if (t.length > 254) return MANUFACTURER_VENDOR_EMAIL_TOO_LONG;
  if (t.includes("..")) return MANUFACTURER_VENDOR_EMAIL_INVALID;

  if (!BASIC_EMAIL_SHAPE.test(t)) return MANUFACTURER_VENDOR_EMAIL_INVALID;

  const at = t.indexOf("@");
  if (at <= 0 || at !== t.lastIndexOf("@")) return MANUFACTURER_VENDOR_EMAIL_INVALID;

  const local = t.slice(0, at);
  const domainPart = t.slice(at + 1).toLowerCase();
  if (!local || !domainPart || /\s/.test(local) || /\s/.test(domainPart)) {
    return MANUFACTURER_VENDOR_EMAIL_INVALID;
  }
  if (domainPart.startsWith(".") || domainPart.endsWith(".")) {
    return MANUFACTURER_VENDOR_EMAIL_INVALID;
  }

  const labels = domainPart.split(".").filter((seg) => seg !== "");
  if (labels.length < 2) return MANUFACTURER_VENDOR_EMAIL_INVALID;

  for (const label of labels) {
    if (!/^[a-z0-9-]+$/.test(label)) return MANUFACTURER_VENDOR_EMAIL_INVALID;
    if (label.startsWith("-") || label.endsWith("-")) return MANUFACTURER_VENDOR_EMAIL_INVALID;
  }

  const last = labels[labels.length - 1];
  const prev = labels[labels.length - 2];
  if (last === prev) return MANUFACTURER_VENDOR_EMAIL_INVALID;
  if (last.length < 2) return MANUFACTURER_VENDOR_EMAIL_INVALID;

  if (!ALLOWED_ENDINGS.has(last)) return MANUFACTURER_VENDOR_EMAIL_DOMAIN_ENDING;

  const allowedCount = labels.filter((label) => ALLOWED_ENDINGS.has(label)).length;
  if (allowedCount !== 1) return MANUFACTURER_VENDOR_EMAIL_SINGLE_TLD;

  return undefined;
}
