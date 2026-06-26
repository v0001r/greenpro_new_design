import axios from "axios";
import type { TeamMemberFormValues } from "@/components/team-management/TeamMemberForm";
import {
  appendSectorsToFormData,
  normalizeSectorIdStrings,
} from "@/lib/standardsSectors";
import {
  normalizeTeamMemberSectorSelection,
  pickTeamMemberSectorsFromApiRecord,
} from "@/lib/teamMemberSectors";
import { api, getPublicApiBaseUrl } from "@/lib/api";
import { listManufacturers } from "@/lib/manufacturerApi";
import { indiaMobileNationalDigits, INDIA_MOBILE_NATIONAL_REGEX } from "@/lib/indiaMobile";
import { splitStoredContactPhone } from "@/lib/phoneValidation";
import { validateAdminPortalEmail } from "@/lib/authClientHelpers";

/** Shown when mobile is taken by another team member or vendor portal user. */
export const TEAM_MEMBER_MOBILE_ALREADY_EXISTS = "Mobile Number already exists";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function extractId(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (Array.isArray(value)) {
    for (const item of value) {
      const nested = extractId(item);
      if (nested) return nested;
    }
    return "";
  }
  if (value && typeof value === "object") {
    const rec = value as Record<string, unknown>;
    return (
      extractId(rec.id) ||
      extractId(rec._id) ||
      extractId(rec.$oid) ||
      extractId(rec.value) ||
      ""
    );
  }
  return "";
}

export function resolveTeamMemberImageUrl(value: unknown): string | null {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (!raw.startsWith("/")) return raw;

  const base = getPublicApiBaseUrl().replace(/\/+$/, "");
  if (!base) return raw;

  // Strip trailing `/api` from API base to reach static `/uploads` on same host.
  const assetBase = base.replace(/\/api$/i, "");
  return assetBase ? `${assetBase}${raw}` : `${base}${raw}`;
}

function toPositiveDisplayOrder(value: unknown): number | undefined {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;
  if (!Number.isFinite(n)) return undefined;
  if (!Number.isInteger(n) || n < 1) return undefined;
  return n;
}

function asNonEmptyString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Collect category id strings from list/detail payloads (array or single id). */
export function extractCategoryIdsFromRecord(r: Record<string, unknown>): string[] {
  const raw =
    r.category_ids ??
    r.categoryIds ??
    r.CategoryIds ??
    r.categories ??
    r.category_list;
  if (Array.isArray(raw)) {
    const out: string[] = [];
    for (const item of raw) {
      if (typeof item === "number" && Number.isFinite(item)) {
        out.push(String(item));
        continue;
      }
      if (typeof item === "string") {
        const t = item.trim();
        if (t) out.push(t);
        continue;
      }
      if (item && typeof item === "object") {
        const o = item as Record<string, unknown>;
        const id = o.id ?? o.category_id ?? o.categoryId;
        if (typeof id === "number" && Number.isFinite(id)) out.push(String(id));
        else if (typeof id === "string" && id.trim()) out.push(id.trim());
      }
    }
    return Array.from(new Set(out));
  }
  const single = r.category_id ?? r.categoryId;
  if (typeof single === "number" && Number.isFinite(single)) return [String(single)];
  if (typeof single === "string" && single.trim()) return [single.trim()];
  return [];
}

/** Team-member create/edit: fixed sector names (Building, Industries, etc.). */
function appendTeamMemberSectorFields(fd: FormData, values: TeamMemberFormValues): void {
  const sectorNames = normalizeTeamMemberSectorSelection(values.sectorIds ?? []);
  if (!sectorNames.length) return;

  fd.append("sectors", JSON.stringify(sectorNames));
  fd.append("sector_names", JSON.stringify(sectorNames));
  sectorNames.forEach((name) => {
    fd.append("sectors[]", name);
    fd.append("sector_names[]", name);
  });

  // Backward compatibility when stored values are still numeric sector ids.
  const numericIds = normalizeSectorIdStrings(values.sectorIds ?? []);
  if (numericIds.length) {
    appendSectorsToFormData(fd, numericIds.map(String));
  }
}

function sectorIdsFromMemberRecord(r: Record<string, unknown>): string[] {
  const fromNames = pickTeamMemberSectorsFromApiRecord(r);
  if (fromNames.length) return fromNames;
  return [];
}

function extractTeamValue(source: Record<string, unknown>): string {
  const direct =
    asNonEmptyString(source.team) ||
    asNonEmptyString(source.teamType) ||
    asNonEmptyString(source.team_type) ||
    asNonEmptyString(source["team type"]) ||
    asNonEmptyString(source.teamName) ||
    asNonEmptyString(source.team_name);
  if (direct) return direct;

  const nestedCandidates = [source.team, source.teamType, source.teamInfo, source.meta];
  for (const item of nestedCandidates) {
    const rec = asRecord(item);
    const nested =
      asNonEmptyString(rec.name) ||
      asNonEmptyString(rec.value) ||
      asNonEmptyString(rec.team) ||
      asNonEmptyString(rec.teamType) ||
      asNonEmptyString(rec.team_name);
    if (nested) return nested;
  }
  return "";
}

/** POST /admin/team-member/create — multipart for optional `image` binary. */
export function buildTeamMemberCreateFormData(values: TeamMemberFormValues): FormData {
  const fd = new FormData();
  fd.append("name", values.name.trim());
  fd.append("email", values.email.trim());
  fd.append("mobile", indiaMobileNationalDigits(values.mobile));
  const uniqueRoleIds = Array.from(
    new Set((values.roleIds ?? []).map((id) => String(id ?? "").trim()).filter(Boolean))
  );
  const hasRole = uniqueRoleIds.length > 0;
  fd.append("portalAccess", hasRole ? "1" : "0");
  if (hasRole) {
    // Backward compatibility for older backends (single role field).
    fd.append("roleId", uniqueRoleIds[0]);
    uniqueRoleIds.forEach((roleId) => fd.append("roleIds[]", roleId));
    fd.append("roleIds", JSON.stringify(uniqueRoleIds));
  }
  const designation = values.designation.trim();
  if (designation) fd.append("designation", designation);
  const displayOrder = values.displayOrder.trim();
  const team = values.team.trim();
  if (displayOrder) {
    fd.append("displayOrder", displayOrder);
    fd.append("display_order", displayOrder);
  }
  fd.append("team", team);
  fd.append("teamType", team);

  const facebookUrl = values.facebookUrl?.trim();
  if (facebookUrl) fd.append("facebookUrl", facebookUrl);

  const twitterUrl = values.twitterUrl?.trim();
  if (twitterUrl) fd.append("twitterUrl", twitterUrl);

  const linkedinUrl = values.linkedinUrl?.trim();
  if (linkedinUrl) fd.append("linkedinUrl", linkedinUrl);
  if (values.image) fd.append("image", values.image);
  if (hasRole) {
    // Hint flags for backend to auto-generate credentials and email them.
    // Safe for backward compatibility: unknown form fields are ignored by older APIs.
    fd.append("autoGeneratePassword", "1");
    fd.append("sendCredentialsEmail", "1");
  }
  appendTeamMemberSectorFields(fd, values);
  return fd;
}

export type BuildTeamMemberEditOptions = {
  /**
   * When true and the member has portal roles, send the same credential hints as create:
   * regenerate password and email it (used when the login email changes).
   */
  resendCredentialsForEmailChange?: boolean;
};

/**
 * Optional portal credentials returned by team-member create/edit when the API
 * regenerates a password (new member or email change with credential flags).
 */
export function extractTeamMemberCredentialsFromResponse(
  data: unknown,
  fallbackEmail: string
): { temporaryPassword: string; credentialEmail: string } {
  const responseObj = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const payloadObj =
    responseObj.data && typeof responseObj.data === "object"
      ? (responseObj.data as Record<string, unknown>)
      : responseObj;
  const temporaryPassword = String(
    payloadObj.temporaryPassword ?? payloadObj.tempPassword ?? payloadObj.password ?? ""
  ).trim();
  const credentialEmail = String(payloadObj.email ?? fallbackEmail ?? "").trim();
  return { temporaryPassword, credentialEmail };
}

/** POST /admin/team-member/edit — multipart; `id` is required (MongoDB id). */
export function buildTeamMemberEditFormData(
  memberId: string,
  values: TeamMemberFormValues,
  options?: BuildTeamMemberEditOptions
): FormData {
  const fd = new FormData();
  fd.append("id", memberId.trim());
  fd.append("name", values.name.trim());
  fd.append("email", values.email.trim());
  fd.append("mobile", indiaMobileNationalDigits(values.mobile));
  // Keep portal access in sync on edit (enable/disable).
  const uniqueRoleIds = Array.from(
    new Set((values.roleIds ?? []).map((id) => String(id ?? "").trim()).filter(Boolean))
  );
  const hasRole = uniqueRoleIds.length > 0;
  fd.append("portalAccess", hasRole ? "1" : "0");
  if (hasRole) {
    // Backward compatibility for older backends (single role field).
    fd.append("roleId", uniqueRoleIds[0]);
    uniqueRoleIds.forEach((roleId) => fd.append("roleIds[]", roleId));
    fd.append("roleIds", JSON.stringify(uniqueRoleIds));
  }
  const designation = values.designation.trim();
  if (designation) fd.append("designation", designation);
  const displayOrder = values.displayOrder.trim();
  const team = values.team.trim();
  if (displayOrder) {
    fd.append("displayOrder", displayOrder);
    fd.append("display_order", displayOrder);
  }
  fd.append("team", team);
  fd.append("teamType", team);

  const facebookUrl = values.facebookUrl?.trim();
  if (facebookUrl) fd.append("facebookUrl", facebookUrl);

  const twitterUrl = values.twitterUrl?.trim();
  if (twitterUrl) fd.append("twitterUrl", twitterUrl);

  const linkedinUrl = values.linkedinUrl?.trim();
  if (linkedinUrl) fd.append("linkedinUrl", linkedinUrl);
  if (values.image) fd.append("image", values.image);
  if (options?.resendCredentialsForEmailChange && hasRole) {
    fd.append("autoGeneratePassword", "1");
    fd.append("sendCredentialsEmail", "1");
  }
  appendTeamMemberSectorFields(fd, values);
  return fd;
}

export type ParsedTeamMemberRow = {
  id: string;
  /** Vendor user id used by RBAC staff-role endpoints (may differ from `id`). */
  vendorUserId?: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  status: boolean;
  /** From API `s_no` when present (for stable S.No sorting). */
  sNo?: number;
  imageUrl?: string | null;
  facebookUrl?: string;
  twitterUrl?: string;
  linkedinUrl?: string;
  displayOrder?: number;
  team?: string;
  /** Selected sector names (Building, Industries, Consumer Products, Facility Services). */
  sectorIds: string[];
};

function extractRowsFromUnknownPayload(data: unknown, depth = 0): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object" || depth > 4) return [];
  const obj = data as Record<string, unknown>;

  const directArrayKeys = [
    "data",
    "members",
    "items",
    "rows",
    "list",
    "results",
    "records",
    "teamMembers",
    "team_members",
    "teamMember",
    "team_member",
    "membersList",
    "staff",
    "staffs",
    "users",
    "docs",
  ] as const;
  for (const key of directArrayKeys) {
    if (Array.isArray(obj[key])) return obj[key] as unknown[];
  }

  const nestedObjectKeys = ["data", "result", "payload"] as const;
  for (const key of nestedObjectKeys) {
    const nested = obj[key];
    const rows = extractRowsFromUnknownPayload(nested, depth + 1);
    if (rows.length) return rows;
  }

  // Fallback: scan any array field whose items look like team-member rows.
  const objectValues = Object.values(obj);
  for (const value of objectValues) {
    if (!Array.isArray(value) || value.length === 0) continue;
    const hasMemberLikeShape = value.some((item) => {
      if (!item || typeof item !== "object") return false;
      const rec = item as Record<string, unknown>;
      return (
        Object.prototype.hasOwnProperty.call(rec, "name") ||
        Object.prototype.hasOwnProperty.call(rec, "email") ||
        Object.prototype.hasOwnProperty.call(rec, "mobile") ||
        Object.prototype.hasOwnProperty.call(rec, "phone") ||
        Object.prototype.hasOwnProperty.call(rec, "designation")
      );
    });
    if (hasMemberLikeShape) return value as unknown[];
  }

  // Fallback: recursively traverse nested objects beyond known key names.
  for (const value of objectValues) {
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const rows = extractRowsFromUnknownPayload(value, depth + 1);
    if (rows.length) return rows;
  }

  // Some backends return a single row object instead of an array.
  const hasMemberShape =
    Object.prototype.hasOwnProperty.call(obj, "name") ||
    Object.prototype.hasOwnProperty.call(obj, "email") ||
    Object.prototype.hasOwnProperty.call(obj, "mobile") ||
    Object.prototype.hasOwnProperty.call(obj, "phone");
  if (hasMemberShape) return [obj];

  return [];
}

/**
 * GET /admin/team-member/list — supports `{ message, data: [...] }` or a raw array.
 * Maps `is_active` → `status`.
 */
export function parseTeamMemberListResponse(data: unknown): ParsedTeamMemberRow[] {
  const rows = extractRowsFromUnknownPayload(data);
  const seenIds = new Set<string>();

  return rows.map((raw, index) => {
    const r = asRecord(raw);
    const idRaw = r.id ?? r._id ?? r.memberId ?? r.teamMemberId;
    const baseId = extractId(idRaw) || `row-${index}`;
    const id = seenIds.has(baseId) ? `${baseId}-${index}` : baseId;
    seenIds.add(id);

    const vendorUserIdRaw =
      r.vendorUserId ?? r.userId ?? r.staffId ?? r.vendor_user_id ?? r.vendor_userId;
    const vendorUserId = extractId(vendorUserIdRaw) || undefined;

    let status = true;
    if (typeof r.is_active === "boolean") status = r.is_active;
    else if (typeof r.status === "boolean") status = r.status;
    else if (typeof r.isActive === "boolean") status = r.isActive;
    else if (r.is_active != null) {
      const s = String(r.is_active).toLowerCase();
      status = s === "true" || s === "1" || s === "active";
    }

    let sNo: number | undefined;
    if (typeof r.s_no === "number" && Number.isFinite(r.s_no)) sNo = r.s_no;
    else if (typeof r.s_no === "string" && r.s_no.trim() !== "") {
      const n = Number(r.s_no);
      if (Number.isFinite(n)) sNo = n;
    }
    if (sNo == null) sNo = index + 1;
    const displayOrderRaw =
      r.displayOrder ??
      r.display_order ??
      r["display order"] ??
      r.order ??
      r.sortOrder ??
      r.sort_order;
    const displayOrder = toPositiveDisplayOrder(displayOrderRaw);
    const team = extractTeamValue(r);
    const sectorIds = sectorIdsFromMemberRecord(r);

    return {
      id,
      vendorUserId,
      name: String(r.name ?? ""),
      designation: String(r.designation ?? r.type ?? r.role ?? ""),
      email: String(r.email ?? ""),
      mobile: String(r.mobile ?? r.phone ?? r.contact ?? "").replace(/\s+/g, ""),
      status,
      sNo,
      imageUrl: resolveTeamMemberImageUrl(
        typeof r.imageUrl === "string"
          ? r.imageUrl
          : typeof r.image === "string"
            ? r.image
            : typeof r.image_path === "string"
              ? r.image_path
            : null
      ),
      facebookUrl: typeof r.facebookUrl === "string" ? r.facebookUrl : undefined,
      twitterUrl: typeof r.twitterUrl === "string" ? r.twitterUrl : undefined,
      linkedinUrl: typeof r.linkedinUrl === "string" ? r.linkedinUrl : undefined,
      displayOrder,
      team: team || undefined,
      sectorIds,
    };
  });
}

/**
 * GET /admin/team-member/:id — `{ message, data: { ... } }` or a plain member object.
 * Reuses list row mapping (`is_active` → `status`, etc.).
 */
export function parseTeamMemberDetailResponse(data: unknown): ParsedTeamMemberRow | null {
  if (data == null || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  const inner =
    root.data != null && typeof root.data === "object" && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root;
  const rows = parseTeamMemberListResponse({ data: [inner as unknown] });
  return rows[0] ?? null;
}

/** Best-effort parse of create response; returns null if no id in payload. */
export function parseTeamMemberCreateResponse(data: unknown): ParsedTeamMemberRow | null {
  if (!data || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;
  const inner =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  const id =
    inner.id != null
      ? String(inner.id)
      : inner._id != null
        ? String(inner._id)
        : "";
  if (!id) return null;

  const vendorUserIdRaw =
    inner.vendorUserId ?? inner.userId ?? inner.staffId ?? inner.vendor_user_id ?? inner.vendor_userId;
  const vendorUserId = extractId(vendorUserIdRaw) || undefined;

  const sectorIds = sectorIdsFromMemberRecord(inner);

  return {
    id,
    vendorUserId,
    name: String(inner.name ?? ""),
    designation: String(inner.designation ?? inner.type ?? inner.role ?? ""),
    email: String(inner.email ?? ""),
    mobile: String(inner.mobile ?? inner.phone ?? inner.contact ?? "").replace(/\s+/g, ""),
    status:
      typeof inner.status === "boolean"
        ? inner.status
        : String(inner.status).toLowerCase() === "true" ||
          String(inner.status).toLowerCase() === "active",
    imageUrl: resolveTeamMemberImageUrl(
      typeof inner.imageUrl === "string"
        ? inner.imageUrl
        : typeof inner.image === "string"
          ? inner.image
          : typeof inner.image_path === "string"
            ? inner.image_path
          : null
    ),
    facebookUrl: typeof inner.facebookUrl === "string" ? inner.facebookUrl : undefined,
    twitterUrl: typeof inner.twitterUrl === "string" ? inner.twitterUrl : undefined,
    linkedinUrl: typeof inner.linkedinUrl === "string" ? inner.linkedinUrl : undefined,
    displayOrder: toPositiveDisplayOrder(inner.displayOrder ?? inner.display_order),
    team: extractTeamValue(inner) || undefined,
    sectorIds,
  };
}

export type TeamMemberDuplicateFieldErrors = {
  email?: string;
  mobile?: string;
};

export type TeamMemberDuplicateCheckRow = {
  id: string;
  email: string;
  mobile: string;
};

export function mergeTeamMemberDuplicateFieldErrors(
  ...parts: TeamMemberDuplicateFieldErrors[]
): TeamMemberDuplicateFieldErrors {
  const out: TeamMemberDuplicateFieldErrors = {};
  for (const part of parts) {
    if (part.email && !out.email) out.email = part.email;
    if (part.mobile && !out.mobile) out.mobile = part.mobile;
  }
  return out;
}

/** Client-side duplicate email/mobile checks (both fields evaluated together). */
export function collectClientTeamMemberDuplicateErrors(args: {
  email: string;
  mobile: string;
  editingMemberId?: string | null;
  editingMemberOriginalMobileNational?: string;
  existingMembers?: TeamMemberDuplicateCheckRow[];
  existingVendorMobiles?: ReadonlySet<string>;
  existingVendorEmails?: ReadonlySet<string>;
}): TeamMemberDuplicateFieldErrors {
  const out: TeamMemberDuplicateFieldErrors = {};
  const emailNorm = args.email.trim().toLowerCase();
  const mobileNational = indiaMobileNationalDigits(args.mobile);
  const excludeId = args.editingMemberId ?? "";

  const emailFormatOk = validateAdminPortalEmail(args.email).valid;
  const mobileFormatOk =
    mobileNational.length === 10 && INDIA_MOBILE_NATIONAL_REGEX.test(mobileNational);

  if (emailFormatOk && emailNorm) {
    const takenInMembers = args.existingMembers?.some(
      (member) =>
        member.id !== excludeId && member.email.trim().toLowerCase() === emailNorm
    );
    const takenInVendors = args.existingVendorEmails?.has(emailNorm);
    if (takenInMembers || takenInVendors) {
      out.email = "This email is already registered.";
    }
  }

  if (mobileFormatOk) {
    const takenInMembers = args.existingMembers?.some(
      (member) =>
        member.id !== excludeId && indiaMobileNationalDigits(member.mobile) === mobileNational
    );
    const originalNational = args.editingMemberOriginalMobileNational ?? "";
    const unchangedOnEdit =
      !!args.editingMemberId && originalNational === mobileNational;
    const takenInVendors =
      !unchangedOnEdit && args.existingVendorMobiles?.has(mobileNational);
    if (takenInMembers || takenInVendors) {
      out.mobile = TEAM_MEMBER_MOBILE_ALREADY_EXISTS;
    }
  }

  return out;
}

/** Normalize vendor / stored phones to 10-digit India mobile when possible. */
export function vendorPhoneToNationalDigits(vendorPhone: string): string {
  const raw = String(vendorPhone ?? "").trim();
  if (!raw) return "";
  const { dialCode, nationalDigits } = splitStoredContactPhone(raw);
  if (dialCode === "+91" && nationalDigits) {
    return nationalDigits.replace(/\D/g, "").slice(0, 10);
  }
  return indiaMobileNationalDigits(raw);
}

/** Load all manufacturer vendor phones/emails for client-side uniqueness checks. */
export async function fetchAllVendorContactUniquenessSets(): Promise<{
  mobiles: Set<string>;
  emails: Set<string>;
}> {
  const mobiles = new Set<string>();
  const emails = new Set<string>();
  const limit = 100;
  let page = 1;
  const maxPages = 50;

  while (page <= maxPages) {
    const res = await listManufacturers({
      page,
      limit,
      sortBy: "updatedAt",
      order: "desc",
    });
    for (const row of res.data) {
      const national = vendorPhoneToNationalDigits(row.vendor_phone ?? "");
      if (national.length === 10 && INDIA_MOBILE_NATIONAL_REGEX.test(national)) {
        mobiles.add(national);
      }
      const email = String(row.vendor_email ?? "").trim().toLowerCase();
      if (email) emails.add(email);
    }
    if (res.data.length < limit || page >= res.totalPages) break;
    page += 1;
  }

  return { mobiles, emails };
}

/** Load all manufacturer vendor phones for client-side uniqueness checks. */
export async function fetchAllVendorMobileNationalDigits(): Promise<Set<string>> {
  const { mobiles } = await fetchAllVendorContactUniquenessSets();
  return mobiles;
}

export function isPhoneDuplicateMessage(text: string): boolean {
  const lower = text.toLowerCase();
  if (/(phone|mobile)(\s+number)?\s+already\s+exists/i.test(text)) return true;
  if (/\bphone\s+number\b/.test(lower) && /\balready\s+exists\b/.test(lower)) return true;
  if (/\b(mobile|phone|contact)\b/.test(lower) && /\b(already|exist|exists|duplicate|taken|unique)\b/.test(lower)) {
    return true;
  }
  return false;
}

function readTeamMemberErrorMessages(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];
  const o = data as Record<string, unknown>;
  const raw = o.message ?? (o.data && typeof o.data === "object"
    ? (o.data as Record<string, unknown>).message
    : undefined);

  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof raw === "string" && raw.trim()) {
    const t = raw.trim();
    if (/[.;,]|\s+\band\b/i.test(t)) {
      return t
        .split(/\.\s+|[,;]|\s+\band\b/i)
        .map((part) => part.trim().replace(/\.$/, ""))
        .filter(Boolean);
    }
    return [t];
  }

  if (typeof o.error === "string" && o.error.trim()) return [o.error.trim()];
  return [];
}

function readStructuredTeamMemberDuplicateErrors(data: unknown): TeamMemberDuplicateFieldErrors {
  if (!data || typeof data !== "object") return {};
  const o = data as Record<string, unknown>;
  const errorsRoot = o.errors ?? o.fieldErrors ?? o.validationErrors;
  if (!errorsRoot || typeof errorsRoot !== "object" || Array.isArray(errorsRoot)) return {};

  const out: TeamMemberDuplicateFieldErrors = {};
  const rec = errorsRoot as Record<string, unknown>;
  for (const [key, value] of Object.entries(rec)) {
    const text = Array.isArray(value)
      ? value.map((item) => String(item)).join(" ").trim()
      : String(value ?? "").trim();
    if (!text) continue;
    if (key === "email" || key === "email_id") out.email = text;
    if (key === "mobile" || key === "phone" || key === "phone_number") {
      out.mobile = isPhoneDuplicateMessage(text) ? TEAM_MEMBER_MOBILE_ALREADY_EXISTS : text;
    }
  }
  return out;
}

/**
 * Map API error body to field messages (duplicate email / phone).
 */
export function parseTeamMemberDuplicateFieldErrors(
  data: unknown
): TeamMemberDuplicateFieldErrors {
  const out: TeamMemberDuplicateFieldErrors = readStructuredTeamMemberDuplicateErrors(data);
  const messages = readTeamMemberErrorMessages(data);

  for (const msg of messages) {
    const lower = msg.toLowerCase();
    const dupHint = /\b(already|exist|exists|duplicate|taken|unique)\b/i.test(lower);
    const emailHint = /\bemail\b/i.test(msg);
    const phoneHint = /\b(mobile|phone|contact)\b/i.test(msg);

    if (emailHint && dupHint && !out.email) {
      out.email = msg;
    }
    if (phoneHint && (dupHint || isPhoneDuplicateMessage(msg)) && !out.mobile) {
      out.mobile = TEAM_MEMBER_MOBILE_ALREADY_EXISTS;
    }
  }

  return out;
}

/** POST /admin/team-member/delete — body `{ id: string }` (MongoDB id). */
export async function deleteTeamMemberById(id: string): Promise<void> {
  const trimmed = String(id ?? "").trim();
  if (!trimmed) throw new Error("Missing team member id");

  const attempts: Array<() => Promise<unknown>> = [
    () => api.post("/admin/team-member/delete", { id: trimmed }),
    () => api.post("/team-member/delete", { id: trimmed }),
    () => api.post("/admin/team-member/delete", { teamMemberId: trimmed }),
    () => api.post("/admin/team-member/delete", { _id: trimmed }),
    () => api.delete(`/admin/team-member/${encodeURIComponent(trimmed)}`),
    () => api.delete(`/team-member/${encodeURIComponent(trimmed)}`),
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      await attempt();
      return;
    } catch (err) {
      lastError = err;
      if (!axios.isAxiosError(err)) break;
      const status = err.response?.status ?? 0;
      if (status !== 404 && status !== 405 && status !== 400) break;
    }
  }

  throw lastError ?? new Error("Failed to delete team member");
}

function pickImageFieldFromRecord(r: Record<string, unknown>): string | null {
  return resolveTeamMemberImageUrl(
    r.imageUrl ??
      r.image ??
      r.image_url ??
      r.profileImage ??
      r.profile_image ??
      r.photo ??
      r.avatar ??
      r.image_path ??
      r.teamMemberImage
  );
}

/** Profile avatar from login `user` payload when the API embeds an image URL. */
export function pickImageUrlFromAuthUserRecord(u: Record<string, unknown>): string | null {
  return pickImageFieldFromRecord(u);
}

/** Match logged-in staff to a team-member row and return their uploaded photo URL. */
export async function fetchTeamMemberPhotoForAuthUser(
  u: Record<string, unknown>
): Promise<string | null> {
  const direct = pickImageUrlFromAuthUserRecord(u);
  if (direct) return direct;

  const email = String(u.email ?? "").trim().toLowerCase();
  const userId = String(
    u.vendorUserId ?? u.userId ?? u._id ?? u.id ?? u.staffId ?? ""
  ).trim();
  if (!email && !userId) return null;

  const loadMembers = async (): Promise<ParsedTeamMemberRow[]> => {
    try {
      const { data } = await api.get<unknown>("/admin/team-member/list");
      return parseTeamMemberListResponse(data);
    } catch {
      const { data } = await api.get<unknown>("/team-member/list");
      return parseTeamMemberListResponse(data);
    }
  };

  try {
    const members = await loadMembers();
    const match = members.find((m) => {
      if (email && m.email.trim().toLowerCase() === email) return true;
      if (userId && (m.vendorUserId === userId || m.id === userId)) return true;
      return false;
    });
    return match?.imageUrl ?? null;
  } catch {
    return null;
  }
}
