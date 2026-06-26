/** Auth email validator aligned to admin forgot-password expectations. */

import { vendorUserFieldsFromAuthUser } from "./vendorUserProfile";

/** Legacy label — admin login/forgot-password use {@link validateAdminPortalEmail} messages. */
export const ENTER_VALID_EMAIL = "Enter a valid email address.";

export const ADMIN_EMAIL_REQUIRED = "Email is required.";
export const ADMIN_EMAIL_TOO_LONG = "Email is too long.";
export const ADMIN_EMAIL_INVALID = "Enter a valid email address.";
export const ADMIN_EMAIL_DOMAIN_ENDING =
  "Email domain must end with .com, .co, or .in only.";
export const ADMIN_EMAIL_SINGLE_TLD =
  "Use only one of .com, .co, or .in in the email address (do not combine them).";

export type AdminPortalEmailValidation =
  | { valid: true }
  | { valid: false; message: string };

const BASIC_EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RESERVED_TLD_LABELS = new Set(["com", "co", "in"]);

/**
 * Admin login / forgot-password email rules: trim, length, no `..`, domain labels,
 * TLD must be exactly one of `.com` / `.co` / `.in` (single occurrence among labels).
 */
export function validateAdminPortalEmail(raw: string): AdminPortalEmailValidation {
  const t = raw.trim();
  if (!t) return { valid: false, message: ADMIN_EMAIL_REQUIRED };
  if (t.length > 254) return { valid: false, message: ADMIN_EMAIL_TOO_LONG };
  if (t.includes("..")) return { valid: false, message: ADMIN_EMAIL_INVALID };

  if (!BASIC_EMAIL_SHAPE.test(t)) return { valid: false, message: ADMIN_EMAIL_INVALID };

  const at = t.indexOf("@");
  if (at <= 0 || at !== t.lastIndexOf("@")) {
    return { valid: false, message: ADMIN_EMAIL_INVALID };
  }

  const local = t.slice(0, at);
  const domainPart = t.slice(at + 1);
  if (!local || !domainPart || /\s/.test(local) || /\s/.test(domainPart)) {
    return { valid: false, message: ADMIN_EMAIL_INVALID };
  }

  const domainLower = domainPart.toLowerCase();
  const labels = domainLower.split(".");
  if (labels.some((label) => label === "") || labels.length < 2) {
    return { valid: false, message: ADMIN_EMAIL_INVALID };
  }

  for (const label of labels) {
    if (!/^[a-z0-9-]+$/.test(label)) return { valid: false, message: ADMIN_EMAIL_INVALID };
    if (label.startsWith("-") || label.endsWith("-")) {
      return { valid: false, message: ADMIN_EMAIL_INVALID };
    }
  }

  const last = labels[labels.length - 1];
  const prev = labels[labels.length - 2];
  if (last === prev) return { valid: false, message: ADMIN_EMAIL_INVALID };

  if (last.length < 2) return { valid: false, message: ADMIN_EMAIL_INVALID };

  if (!RESERVED_TLD_LABELS.has(last)) {
    return { valid: false, message: ADMIN_EMAIL_DOMAIN_ENDING };
  }

  let reservedLabelCount = 0;
  for (const label of labels) {
    if (RESERVED_TLD_LABELS.has(label)) reservedLabelCount += 1;
  }
  if (reservedLabelCount !== 1) {
    return { valid: false, message: ADMIN_EMAIL_SINGLE_TLD };
  }

  return { valid: true };
}

/** Boolean helper — prefers {@link validateAdminPortalEmail} for messages. */
export function isValidAuthEmail(value: string): boolean {
  return validateAdminPortalEmail(value).valid;
}

export type StoredUser = {
  id: string;
  email: string;
  name: string;
  type?: string;
  /** From vendorusers / nested vendorUser on login — used by Edit Profile. */
  designation?: string;
  mobile?: string;
  vendorUserId?: string;
};

/** Supports `{ data: { accessToken, refreshToken, user } }` and legacy `{ access_token, user }`. */
export function parseLoginResponse(data: unknown): {
  accessToken: string;
  refreshToken?: string;
  user: StoredUser;
} | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;

  const inner =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  const accessToken =
    (typeof inner.accessToken === "string" && inner.accessToken) ||
    (typeof inner.access_token === "string" && inner.access_token) ||
    (typeof root.access_token === "string" && root.access_token) ||
    "";

  const refreshToken =
    (typeof inner.refreshToken === "string" && inner.refreshToken) ||
    (typeof inner.refresh_token === "string" && inner.refresh_token) ||
    (typeof root.refresh_token === "string" && root.refresh_token) ||
    undefined;

  const rawUser = inner.user ?? root.user;
  if (!rawUser || typeof rawUser !== "object") return null;
  const u = rawUser as Record<string, unknown>;
  const id = String(u.id ?? "");
  const email = String(u.email ?? "");
  const name = String(u.name ?? "");
  if (!accessToken || !id || !email) return null;

  const fromVendorUser = vendorUserFieldsFromAuthUser(u);

  return {
    accessToken,
    refreshToken,
    user: {
      id,
      email,
      name,
      type: typeof u.type === "string" ? u.type : undefined,
      ...fromVendorUser,
    },
  };
}

/** Shown on admin login / forgot-password when the account has no portal (staff) access. */
export const PORTAL_ACCESS_RESTRICTED_MESSAGE = "Portal Access Restricted";

function pushValidationErrors(parts: string[], errors: unknown) {
  if (!Array.isArray(errors) || !errors.length) return;
  for (const item of errors) {
    if (typeof item === "string" && item.trim()) parts.push(item.trim());
    if (item && typeof item === "object") {
      const er = item as Record<string, unknown>;
      if (typeof er.message === "string" && er.message.trim()) parts.push(er.message.trim());
      if (typeof er.msg === "string" && er.msg.trim()) parts.push(er.msg.trim());
      if (typeof er.error === "string" && er.error.trim()) parts.push(er.error.trim());
    }
  }
}

function collectAuthErrorText(data: unknown): string {
  if (data == null || typeof data !== "object") return "";
  const o = data as Record<string, unknown>;
  const parts: string[] = [];
  const push = (v: unknown) => {
    if (typeof v === "string" && v.trim()) parts.push(v.trim());
    if (Array.isArray(v)) parts.push(v.map((x) => String(x)).join(" "));
  };
  push(o.message);
  push(o.error);
  push(o.reason);
  pushValidationErrors(parts, o.errors);
  if (o.data && typeof o.data === "object") {
    const d = o.data as Record<string, unknown>;
    push(d.message);
    push(d.error);
    push(d.reason);
    pushValidationErrors(parts, d.errors);
  }
  return parts.join(" ").trim();
}

/**
 * When login/forgot-password fails because the user exists but has no portal roles,
 * return the fixed user-facing message. Relies on API body (`code` or message text);
 * see backend prompt if the API still returns only "Invalid credentials".
 */
export function getPortalAccessRestrictedMessageIfApplicable(
  data: unknown,
  _status?: number
): string | null {
  if (!data || typeof data !== "object") return null;
  const o = data as Record<string, unknown>;
  const innerCode =
    o.data && typeof o.data === "object"
      ? (o.data as Record<string, unknown>).code
      : undefined;
  const code = String(o.code ?? innerCode ?? "").toUpperCase().trim();
  if (
    code === "PORTAL_ACCESS_DENIED" ||
    code === "NO_PORTAL_ACCESS" ||
    code === "PORTAL_ACCESS_RESTRICTED" ||
    code === "FORBIDDEN_PORTAL" ||
    code === "NO_ROLES" ||
    code === "NO_ROLE_ASSIGNED" ||
    code === "STAFF_NO_PORTAL" ||
    code === "PORTAL_DISABLED"
  ) {
    return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  }

  const text = collectAuthErrorText(data).toLowerCase();
  if (!text) return null;

  if (text.includes("portal access restricted")) return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  if (
    text.includes("admin portal allows only") ||
    text.includes("vendor portal allows only")
  ) {
    return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  }
  if (
    (text.includes("admin portal") || text.includes("this portal")) &&
    /role|roles|access|denied|restrict|forbidden|not\s+allowed|disabled|login/i.test(text)
  ) {
    return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  }
  if (
    /(must|required|unable).{0,60}(role|roles)/i.test(text) &&
    /portal|admin\s+access|admin\s+portal/i.test(text)
  ) {
    return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  }
  if (
    text.includes("portal access") &&
    (text.includes("denied") ||
      text.includes("restricted") ||
      text.includes("not granted") ||
      text.includes("disabled") ||
      text.includes("revoked"))
  ) {
    return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  }
  if (text.includes("no portal access")) return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  if (text.includes("without portal")) return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  if (
    (text.includes("no role") || text.includes("no roles")) &&
    (text.includes("assign") || text.includes("portal") || text.includes("access"))
  ) {
    return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  }
  if (text.includes("staff") && text.includes("no role")) return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  if (text.includes("not authorized") && text.includes("portal")) {
    return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  }

  return null;
}

const PORTAL_RESTRICT_CODES = new Set([
  "PORTAL_ACCESS_DENIED",
  "NO_PORTAL_ACCESS",
  "PORTAL_ACCESS_RESTRICTED",
  "FORBIDDEN_PORTAL",
  "NO_ROLES",
  "NO_ROLE_ASSIGNED",
  "STAFF_NO_PORTAL",
  "PORTAL_DISABLED",
]);

function keyIndicatesPortalGateFalse(key: string): boolean {
  const n = key.replace(/_/g, "").toLowerCase();
  return (
    n.includes("portalaccess") ||
    n.includes("hasportal") ||
    (n.includes("portal") && (n.includes("allow") || n.includes("enabled"))) ||
    n === "portalallowed"
  );
}

/** Some APIs embed `{ statusCode: 403 }` while still returning HTTP 200. */
export function extractHttpStatusFromApiBody(data: unknown): number | undefined {
  if (!data || typeof data !== "object") return undefined;
  const pick = (o: Record<string, unknown>): number | undefined => {
    const s = o.statusCode ?? o.status_code;
    if (typeof s === "number" && s >= 400) return s;
    return undefined;
  };
  const root = data as Record<string, unknown>;
  const a = pick(root);
  if (a !== undefined) return a;
  if (root.data && typeof root.data === "object") {
    const b = pick(root.data as Record<string, unknown>);
    if (b !== undefined) return b;
  }
  if (root.error && typeof root.error === "object") {
    const c = pick(root.error as Record<string, unknown>);
    if (c !== undefined) return c;
  }
  return undefined;
}

function isDeniedPortalGateValue(value: unknown): boolean {
  return value === false || value === 0 || value === "0";
}

function deepFindPortalRestrictionSignal(value: unknown, depth: number): boolean {
  if (depth > 12 || value == null) return false;

  if (typeof value === "object" && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>;
    const code = rec.code;
    if (typeof code === "string" && PORTAL_RESTRICT_CODES.has(code.trim().toUpperCase())) {
      return true;
    }
    for (const [k, v] of Object.entries(rec)) {
      if (keyIndicatesPortalGateFalse(k) && isDeniedPortalGateValue(v)) return true;
      if (deepFindPortalRestrictionSignal(v, depth + 1)) return true;
    }
    return false;
  }

  if (Array.isArray(value)) {
    return value.some((item) => deepFindPortalRestrictionSignal(item, depth + 1));
  }

  return false;
}

function deepScanReasonStringsForPortal(value: unknown, depth: number): string | null {
  if (depth > 12 || value == null) return null;
  if (typeof value === "object" && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>;
    for (const key of ["reason", "failureReason", "skipReason", "cause", "detail"]) {
      const v = rec[key];
      if (typeof v === "string" && v.trim()) {
        const portal = getPortalAccessRestrictedMessageIfApplicable({ message: v.trim() });
        if (portal) return portal;
      }
    }
    for (const v of Object.values(rec)) {
      const r = deepScanReasonStringsForPortal(v, depth + 1);
      if (r) return r;
    }
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const r = deepScanReasonStringsForPortal(item, depth + 1);
      if (r) return r;
    }
  }
  return null;
}

/**
 * Forgot-password often returns HTTP 200 with a generic “email sent” message even when the
 * backend skipped sending (e.g. staff without portal). This aggregates signals from nested JSON.
 */
export function getForgotPasswordPortalRestrictedMessage(
  data: unknown,
  httpStatus?: number
): string | null {
  const bodyStatus = extractHttpStatusFromApiBody(data);
  const fromText = getPortalAccessRestrictedMessageIfApplicable(data, bodyStatus);
  if (fromText) return fromText;
  const fromReason = deepScanReasonStringsForPortal(data, 0);
  if (fromReason) return fromReason;
  if (deepFindPortalRestrictionSignal(data, 0)) return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  if (bodyStatus === 403 || httpStatus === 403) return PORTAL_ACCESS_RESTRICTED_MESSAGE;
  return null;
}

/** Supports `{ message }` or `{ data: { message } }`. */
export function parseForgotPasswordMessage(data: unknown): string {
  if (!data || typeof data !== "object") {
    return "If the email exists, a new password has been sent to your email.";
  }
  const o = data as Record<string, unknown>;
  if (typeof o.message === "string" && o.message.trim()) return o.message.trim();
  if (o.data && typeof o.data === "object") {
    const d = o.data as Record<string, unknown>;
    if (typeof d.message === "string" && d.message.trim()) return d.message.trim();
  }
  return "If the email exists, a new password has been sent to your email.";
}
