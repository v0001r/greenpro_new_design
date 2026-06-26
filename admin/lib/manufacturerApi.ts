import { api, putMultipart } from "@/lib/api";

export type ManufacturerStatus = 0 | 1 | 2;
export type VendorStatus = 0 | 1 | 2;

export type ManufacturerScope = "verified" | "unverified";
export type ManufacturerVendorStatusFilter = "active" | "inactive";

export type ManufacturerRecord = {
  _id: string;
  manufacturerName: string;
  gpInternalId?: string;
  manufacturerInitial?: string;
  manufacturerImage?: string;
  manufacturer_image?: string;
  manufacturerStatus: ManufacturerStatus;
  vendor_name?: string;
  vendor_email?: string;
  vendor_phone?: string;
  vendorUserId?: string;
  vendor_status?: VendorStatus;
  /** When `false`, vendor portal email is not verified — admin unverified queue should exclude (server-side). */
  vendorPortalEmailVerified?: boolean;
  /** API may return toggle label instead of numeric vendor_status. */
  statusToggle?: "On" | "Off" | string;
  status_toggle?: string;
  manufacturer_product_count?: number;
  manufacturer_vendor_count?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type ManufacturersListResponse = {
  success: boolean;
  message?: string;
  data: ManufacturerRecord[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
};

/** Active when statusToggle is On, else vendor_status 1; 0 and 2 are inactive. */
export function isManufacturerVendorActive(record: ManufacturerRecord): boolean {
  const toggle = String(record.statusToggle ?? record.status_toggle ?? "").trim();
  if (/^on$/i.test(toggle)) return true;
  if (/^off$/i.test(toggle)) return false;
  return Number(record.vendor_status ?? 0) === 1;
}

/** Maps More Filters status multiselect to `status` query (omit when both or none). */
export function buildManufacturerStatusQuery(
  vendorStatus: string[]
): string | undefined {
  const picks = vendorStatus.filter(
    (s): s is ManufacturerVendorStatusFilter => s === "active" || s === "inactive"
  );
  if (picks.length === 0 || picks.length >= 2) return undefined;
  return picks[0];
}

/** Legacy numeric filter some list endpoints still apply on page 2+. */
export function vendorStatusFromStatusQuery(
  status?: string
): VendorStatus | undefined {
  if (status === "active") return 1;
  if (status === "inactive") return 0;
  return undefined;
}

/** Ensures rows match the selected status when the API returns a mixed page. */
export function filterManufacturersByStatus(
  rows: ManufacturerRecord[],
  status?: string
): ManufacturerRecord[] {
  if (!status || status.includes(",")) return rows;
  if (status === "active") return rows.filter(isManufacturerVendorActive);
  if (status === "inactive") return rows.filter((m) => !isManufacturerVendorActive(m));
  return rows;
}

/** Same initial rules as {@link ManufacturersTable} (display column). */
function manufacturerListSearchInitials(m: ManufacturerRecord): string {
  const direct = String(m.manufacturerInitial ?? "").trim();
  if (direct) return direct;
  const parts = String(m.manufacturerName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "";
  const init =
    parts.length === 1
      ? parts[0].slice(0, 3)
      : `${parts[0][0] ?? ""}${parts[1][0] ?? ""}${parts[2]?.[0] ?? ""}`;
  return init.toUpperCase().slice(0, 5);
}

function listSearchDigitsOnly(value: unknown): string {
  return String(value ?? "").replace(/\D/g, "");
}

/**
 * Matches the admin list search bar against manufacturer id (`gpInternalId`, `_id`),
 * name, stored + display initial, phone (substring and digit-only), and email.
 * Use after API `search` to drop rows the backend matched on hidden columns, or
 * with a full unfiltered fetch when the backend search is name-only.
 */
export function manufacturerMatchesListSearchBar(
  m: ManufacturerRecord,
  rawNeedle: string
): boolean {
  const needle = rawNeedle.trim().toLowerCase();
  if (!needle) return true;
  const fields = [
    m._id,
    m.gpInternalId,
    m.manufacturerName,
    String(m.manufacturerInitial ?? "").trim(),
    manufacturerListSearchInitials(m),
    m.vendor_phone,
    m.vendor_email,
  ];
  if (fields.some((x) => String(x ?? "").toLowerCase().includes(needle))) return true;

  const needleDigits = listSearchDigitsOnly(needle);
  if (needleDigits.length >= 3) {
    const phoneDigits = listSearchDigitsOnly(m.vendor_phone);
    if (phoneDigits && phoneDigits.includes(needleDigits)) return true;
    const gpDigits = listSearchDigitsOnly(m.gpInternalId);
    if (gpDigits && gpDigits.includes(needleDigits)) return true;
    const idDigits = listSearchDigitsOnly(m._id);
    if (idDigits && idDigits.includes(needleDigits)) return true;
  }
  return false;
}

/**
 * Admin “unverified manufacturers” queue: eligible only after vendor portal email is verified.
 * Backend should filter; use this for client-side alignment when the API returns the flag.
 */
export function isManufacturerEligibleForUnverifiedAdminQueue(m: ManufacturerRecord): boolean {
  return m.vendorPortalEmailVerified !== false;
}

/** Sort key for GET /api/manufacturers (newly verified first → `updatedAt` desc). */
export type ManufacturerListSortBy = "createdAt" | "updatedAt" | "manufacturerName";

function parseManufacturerTimestampMs(value: string | undefined): number {
  if (!value?.trim()) return 0;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : 0;
}

/** Prefer `updatedAt` (verification / last change), then `createdAt`. */
export function manufacturerVerifiedRecencyMs(m: ManufacturerRecord): number {
  const updated = parseManufacturerTimestampMs(m.updatedAt);
  if (updated) return updated;
  return parseManufacturerTimestampMs(m.createdAt);
}

/** Newest verified / recently updated manufacturers first. */
export function compareManufacturersByVerifiedRecency(
  a: ManufacturerRecord,
  b: ManufacturerRecord
): number {
  return manufacturerVerifiedRecencyMs(b) - manufacturerVerifiedRecencyMs(a);
}

export function sortManufacturersByVerifiedRecency(
  rows: ManufacturerRecord[]
): ManufacturerRecord[] {
  return [...rows].sort(compareManufacturersByVerifiedRecency);
}

function normalizeManufacturerRecord(raw: unknown): ManufacturerRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = r._id ?? r.id;
  if (id == null) return null;

  const name = String(r.manufacturerName ?? r.manufacturer_name ?? "").trim();
  const toggleRaw = r.statusToggle ?? r.status_toggle;
  const toggle =
    toggleRaw == null || toggleRaw === ""
      ? undefined
      : String(toggleRaw).trim();

  let vendor_status = r.vendor_status;
  if (vendor_status == null && toggle) {
    vendor_status = /^on$/i.test(toggle) ? 1 : /^off$/i.test(toggle) ? 0 : undefined;
  }

  const emailVerifiedRaw = r.vendorPortalEmailVerified ?? r.vendor_portal_email_verified;
  const emailVerifiedParsed = coerceCheckFlag(emailVerifiedRaw);
  const vendorPortalEmailVerified =
    emailVerifiedParsed === null ? undefined : emailVerifiedParsed;

  return {
    _id: String(id),
    manufacturerName: name,
    gpInternalId: String(r.gpInternalId ?? r.gp_internal_id ?? "").trim() || undefined,
    manufacturerInitial:
      String(r.manufacturerInitial ?? r.manufacturer_initial ?? "").trim() || undefined,
    manufacturerImage: String(r.manufacturerImage ?? r.manufacturer_image ?? "").trim() || undefined,
    manufacturer_image: String(r.manufacturer_image ?? r.manufacturerImage ?? "").trim() || undefined,
    manufacturerStatus: Number(r.manufacturerStatus ?? r.manufacturer_status ?? 0) as ManufacturerStatus,
    vendor_name: String(r.vendor_name ?? "").trim() || undefined,
    vendor_email: String(r.vendor_email ?? r.vendorEmail ?? "").trim() || undefined,
    vendor_phone: String(r.vendor_phone ?? "").trim() || undefined,
    vendorUserId:
      String(
        r.vendorUserId ??
          r.vendor_user_id ??
          r.vendor_userId ??
          r.userId ??
          r.user_id ??
          ""
      ).trim() || undefined,
    vendor_status:
      vendor_status === undefined || vendor_status === null
        ? undefined
        : (Number(vendor_status) as VendorStatus),
    vendorPortalEmailVerified,
    statusToggle: toggle as ManufacturerRecord["statusToggle"],
    status_toggle: toggle,
    manufacturer_product_count: Number(r.manufacturer_product_count ?? r.product_count ?? 0) || undefined,
    manufacturer_vendor_count: Number(r.manufacturer_vendor_count ?? r.vendor_count ?? 0) || undefined,
    createdAt: r.createdAt != null ? String(r.createdAt) : undefined,
    updatedAt: r.updatedAt != null ? String(r.updatedAt) : undefined,
  };
}

function normalizeManufacturersListPayload(
  raw: unknown,
  defaults: { page: number; limit: number }
): ManufacturersListResponse {
  if (Array.isArray(raw)) {
    const rows = raw
      .map(normalizeManufacturerRecord)
      .filter((r): r is ManufacturerRecord => r != null);
    const total = rows.length;
    const limit = defaults.limit;
    return {
      success: true,
      message: "",
      data: rows,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      page: defaults.page,
      limit,
    };
  }

  const root = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const inner = root.data;
  let rawRows: unknown[] = [];
  if (Array.isArray(inner)) {
    rawRows = inner;
  } else if (inner && typeof inner === "object") {
    const d = inner as Record<string, unknown>;
    if (Array.isArray(d.data)) rawRows = d.data;
    else if (Array.isArray(d.rows)) rawRows = d.rows;
    else if (Array.isArray(d.manufacturers)) rawRows = d.manufacturers;
    else {
      rawRows = [];
    }
  } else if (Array.isArray(root.manufacturers)) {
    rawRows = root.manufacturers;
  }

  const rows = rawRows
    .map(normalizeManufacturerRecord)
    .filter((r): r is ManufacturerRecord => r != null);

  const meta =
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? (inner as Record<string, unknown>)
      : root;

  const totalRaw =
    root.total ??
    meta.total ??
    meta.count ??
    (root.meta && typeof root.meta === "object"
      ? (root.meta as Record<string, unknown>).total
      : undefined);
  const total = Number(totalRaw);
  const page = Number(root.page ?? meta.page ?? defaults.page) || defaults.page;
  const limit = Number(root.limit ?? meta.limit ?? defaults.limit) || defaults.limit;
  const totalPagesRaw = Number(root.totalPages ?? meta.totalPages ?? meta.total_pages);
  const totalPages = Number.isFinite(totalPagesRaw) && totalPagesRaw > 0
    ? totalPagesRaw
    : Math.max(1, Math.ceil((Number.isFinite(total) ? total : rows.length) / limit));

  return {
    success: Boolean(root.success ?? true),
    message: typeof root.message === "string" ? root.message : "",
    data: rows,
    total: Number.isFinite(total) ? total : rows.length,
    totalPages,
    page,
    limit,
  };
}

export async function listManufacturers(params: {
  page: number;
  limit: number;
  /** Preferred list filter: `verified` | `unverified`. */
  scope?: ManufacturerScope;
  /** Comma-separated `active,inactive` or single value; omit when both/none selected. */
  status?: string;
  /** @deprecated Prefer `scope` + `status`. */
  manufacturerStatus?: ManufacturerStatus;
  /** @deprecated Prefer `status=active|inactive`. */
  vendor_status?: VendorStatus;
  search?: string;
  manufacturerName?: string;
  gpInternalId?: string;
  manufacturerInitial?: string;
  sortBy?: ManufacturerListSortBy;
  order?: "asc" | "desc";
}): Promise<ManufacturersListResponse> {
  const query: Record<string, string | number> = {
    page: params.page,
    limit: params.limit,
  };

  if (params.scope) {
    query.scope = params.scope;
  } else if (params.manufacturerStatus !== undefined && params.manufacturerStatus !== null) {
    query.manufacturerStatus = Number(params.manufacturerStatus);
  }

  const status = params.status?.trim();
  if (status) {
    /** `status=active|inactive` is authoritative; avoid also sending vendor_status=0
     * which excludes inactive vendors with vendor_status=2. */
    query.status = status;
  } else if (
    params.vendor_status !== undefined &&
    params.vendor_status !== null
  ) {
    query.vendor_status = Number(params.vendor_status);
  }

  const search = params.search?.trim();
  if (search) query.search = search;

  const manufacturerName = params.manufacturerName?.trim();
  const gpInternalId = params.gpInternalId?.trim();
  const manufacturerInitial = params.manufacturerInitial?.trim();

  if (manufacturerName) query.manufacturerName = manufacturerName;
  if (gpInternalId) query.gpInternalId = gpInternalId;
  if (manufacturerInitial) query.manufacturerInitial = manufacturerInitial;

  if (params.sortBy) query.sortBy = params.sortBy;
  if (params.order) query.order = params.order;

  const { data: raw } = await api.get<unknown>("/api/manufacturers", { params: query });
  return normalizeManufacturersListPayload(raw, { page: params.page, limit: params.limit });
}

/** Page size for admin manufacturer export (multi-page fetch). */
export const MANUFACTURERS_EXPORT_PAGE_SIZE = 200;
/** Safety cap so a buggy API cannot loop forever. */
export const MANUFACTURERS_EXPORT_MAX_PAGES = 500;

export type ManufacturerListRequest = Parameters<typeof listManufacturers>[0];

/**
 * Fetches all pages for the same list filters (verified / unverified export, etc.).
 */
export async function fetchAllManufacturerListPages(
  base: Omit<ManufacturerListRequest, "page" | "limit">,
  options?: { pageSize?: number; maxPages?: number }
): Promise<ManufacturerRecord[]> {
  const pageSize = options?.pageSize ?? MANUFACTURERS_EXPORT_PAGE_SIZE;
  const maxPages = options?.maxPages ?? MANUFACTURERS_EXPORT_MAX_PAGES;
  const out: ManufacturerRecord[] = [];
  let totalPages = 1;
  for (let page = 1; page <= totalPages && page <= maxPages; page += 1) {
    const res = await listManufacturers({ ...base, page, limit: pageSize });
    const chunk = Array.isArray(res.data) ? res.data : [];
    out.push(...chunk);
    totalPages = Math.max(1, Number(res.totalPages ?? 1));
    if (chunk.length === 0) break;
  }
  return out;
}

export async function getManufacturerById(id: string): Promise<ManufacturerRecord> {
  // As requested: use GET /api/manufacturers and send the id in the request "payload".
  // GET requests don't have a body; so we send it as query params.
  const { data } = await api.get<unknown>("/api/manufacturers", {
    params: { id },
  });

  // Accept a few common backend response shapes.
  const root = data && typeof data === "object" ? (data as Record<string, unknown>) : data;
  const inner =
    root && typeof root === "object" && "data" in root
      ? (root as Record<string, unknown>).data
      : root;

  if (Array.isArray(inner)) {
    const found = inner.find(
      (x) =>
        x &&
        typeof x === "object" &&
        String((x as Record<string, unknown>)._id) === String(id)
    );
    if (!found) throw new Error("Manufacturer not found");
    const normalized = normalizeManufacturerRecord(found);
    if (!normalized) throw new Error("Manufacturer not found");
    return normalized;
  }

  if (inner && typeof inner === "object") {
    const normalized = normalizeManufacturerRecord(inner);
    if (!normalized) throw new Error("Manufacturer not found");
    return normalized;
  }

  throw new Error("Invalid manufacturer response");
}

function coerceCheckFlag(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const s = value.trim().toLowerCase();
    if (s === "true" || s === "1" || s === "yes") return true;
    if (s === "false" || s === "0" || s === "no") return false;
  }
  return null;
}

/** Parse check-vendor-email body: true = can use, false = taken, null = unknown. */
export function parseManufacturerVendorEmailCheckResult(data: unknown): boolean | null {
  const visit = (node: unknown): boolean | null => {
    if (node == null || typeof node !== "object" || Array.isArray(node)) return null;
    const o = node as Record<string, unknown>;

    if ("available" in o) {
      const v = coerceCheckFlag(o.available);
      if (v != null) return v;
    }
    if ("isAvailable" in o) {
      const v = coerceCheckFlag(o.isAvailable);
      if (v != null) return v;
    }
    if ("isUnique" in o) {
      const v = coerceCheckFlag(o.isUnique);
      if (v != null) return v;
    }
    if ("exists" in o) {
      const ex = coerceCheckFlag(o.exists);
      if (ex != null) return !ex;
    }
    if ("duplicate" in o) {
      const dup = coerceCheckFlag(o.duplicate);
      if (dup != null) return !dup;
    }

    if ("data" in o) return visit(o.data);
    if ("result" in o) return visit(o.result);
    return null;
  };

  return visit(data);
}

/** Check vendor email is not used by another manufacturer / user (admin edit drawer). */
export async function checkManufacturerVendorEmailAvailable(
  manufacturerId: string,
  email: string
): Promise<boolean | null> {
  const trimmed = email.trim();
  if (!trimmed) return false;
  try {
    const { data } = await api.get<unknown>(
      `/api/manufacturers/${encodeURIComponent(manufacturerId)}/check-vendor-email`,
      { params: { email: trimmed } }
    );
    const parsed = parseManufacturerVendorEmailCheckResult(data);
    return parsed;
  } catch {
    return null;
  }
}

export async function updateManufacturer(
  id: string,
  payload: Partial<{
    manufacturerName: string;
    gpInternalId: string;
    manufacturerInitial: string;
    vendor_name: string;
    vendor_email: string;
    vendor_phone: string;
    manufacturerStatus: ManufacturerStatus;
    vendor_status: VendorStatus;
  }>
): Promise<void> {
  await api.put(`/api/manufacturers/${encodeURIComponent(id)}`, payload);
}

export async function deleteManufacturer(id: string): Promise<void> {
  await api.delete(`/api/manufacturers/${encodeURIComponent(id)}`);
}

export async function updateManufacturerWithImage(
  id: string,
  payload: {
    manufacturerName: string;
    /** Omit to leave server value unchanged (verified) or not send (unverified). */
    gpInternalId?: string;
    manufacturerInitial?: string;
    vendor_name?: string;
    vendor_email?: string;
    vendor_phone?: string;
    image?: File | null;
    removeExistingImage?: boolean;
  }
): Promise<ManufacturerRecord | null> {
  const fd = new FormData();
  fd.append("manufacturerName", payload.manufacturerName.trim());

  const gp = payload.gpInternalId?.trim();
  if (gp) fd.append("gpInternalId", gp);

  const init = payload.manufacturerInitial?.trim();
  if (init) fd.append("manufacturerInitial", init);

  const vn = payload.vendor_name?.trim();
  if (vn) fd.append("vendor_name", vn);

  const ve = payload.vendor_email?.trim();
  if (ve) fd.append("vendor_email", ve);

  const vp = payload.vendor_phone?.trim();
  if (vp) fd.append("vendor_phone", vp);

  if (payload.image) {
    fd.append("image", payload.image);
    fd.append("manufacturer_image", payload.image);
  }
  if (payload.removeExistingImage && !payload.image) {
    fd.append("remove_image", "1");
    fd.append("delete_image", "1");
    fd.append("manufacturer_image", "");
  }
  const { data } = await putMultipart<unknown>(`/api/manufacturers/${encodeURIComponent(id)}`, fd);
  return parseManufacturerPutResponse(data);
}

function parseManufacturerPutResponse(raw: unknown): ManufacturerRecord | null {
  if (raw == null || typeof raw !== "object") return null;
  const root = raw as Record<string, unknown>;
  const inner = root.data;
  let candidate: unknown = inner ?? root;
  if (inner && typeof inner === "object" && "data" in (inner as object)) {
    const d = (inner as Record<string, unknown>).data;
    if (d && typeof d === "object") candidate = d;
    else candidate = inner;
  }
  if (candidate && typeof candidate === "object" && "_id" in (candidate as object)) {
    return candidate as ManufacturerRecord;
  }
  if (root._id) return root as ManufacturerRecord;
  return null;
}

export async function toggleVerifiedManufacturerActive(
  id: string,
  nextActive: boolean
): Promise<void> {
  // Swagger: PATCH /api/manufacturers/{id}/status
  // If body contains vendor_status (0/1), sets it while keeping manufacturerStatus=1 (verified).
  await api.patch(`/api/manufacturers/${encodeURIComponent(id)}/status`, {
    vendor_status: nextActive ? 1 : 0,
  });
}

export async function verifyManufacturer(id: string): Promise<void> {
  // Swagger: PATCH /api/manufacturers/{id}/status toggles manufacturerStatus (1 <-> 2).
  await api.patch(`/api/manufacturers/${encodeURIComponent(id)}/status`);
}

export async function deleteUnverifiedManufacturer(id: string): Promise<void> {
  await api.post("/api/admin/manufacturers/delete_unverified_manufacturer_by_id", {
    manufacturer_id: id,
  });
}

