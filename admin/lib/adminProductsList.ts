/** Admin products list — manufacturer → URN → EOI hierarchy (un-certified and related tabs). */

import {
  isValidMongoObjectId,
  readMongoProductIdFromApiRow,
  readProductIdForAdminMutation,
} from "@/lib/productMongoId";
import { parseEoiCategoryFieldsFromApi, parseProductStatusCode, parseUrnStatusCode } from "@/lib/productCategoryChange";
import { normalizeStoredProductImagePath } from "@/lib/storedMediaPath";
import type { RenewUrnStatusLabel } from "@/lib/renew/urnStatus";

export type UncertifiedEoiStatus = "Pending" | "Submitted" | "Certified" | "Approved" | "Rejected" | "Expired";
export type UncertifiedUrnStatus =
  | "Submitted"
  | "Active"
  | "Inactive"
  | "Pending"
  | "Certified"
  | "Rejected"
  | "Expired"
  | RenewUrnStatusLabel;

export interface UncertifiedEoi {
  /** Stable React key (may be synthetic when API omits _id). */
  id: string;
  /** MongoDB product document id — required for PUT/DELETE; empty if API did not return _id. */
  productMongoId: string;
  /** Mongo `_id` or numeric `productId` for restore / mutation PATCH bodies. */
  productApiId: string;
  /** Category document `_id` when the list API returns it (for edit form default). */
  categoryMongoId: string;
  /** Sector id when list API returns it (filters). */
  sectorId: string;
  /** Sector display name when list API returns it. */
  sector: string;
  eoiNumber: string;
  clientName: string;
  productName: string;
  productDetails: string;
  category: string;
  date: string;
  status: UncertifiedEoiStatus;
  /** Numeric `productStatus` from list API (2 = certified). */
  productStatusCode: number | null;
  /** From list API — whether admin may change category on this EOI. */
  categoryEditable: boolean;
  /** From list API — reason when `categoryEditable` is false. */
  categoryChangeBlockReason: string | null;
  /** Numeric URN workflow status when returned on the EOI row. */
  urnWorkflowStatus: number | null;
  phone: string;
  email: string;
  location: string;
  state: string;
  city: string;
  /** Product validity end date (when provided by API). */
  validTill: string;
  /** Product image URL/path when list API returns it. */
  productImage: string;
}

export type RejectedRestoreTarget = "uncertified" | "certified";

export interface UncertifiedUrn {
  urn: string;
  createdDate: string;
  createdDateIso: string;
  status: UncertifiedUrnStatus;
  /** Numeric `urn_status` / `urnStatus` when the list API returns a code. */
  urnStatusCode: number | null;
  totalEoi: number;
  eois: UncertifiedEoi[];
  /** Present on rejected list rows when API evaluates certified siblings on the URN. */
  hasCertifiedProducts?: boolean;
  certifiedProductCount?: number;
  rejectedProductCount?: number;
  allowedTargets?: RejectedRestoreTarget[];
}

export interface UncertifiedManufacturer {
  id: string;
  name: string;
  totalUrns: number;
  totalEois: number;
  urns: UncertifiedUrn[];
}

export type ApiUncertifiedEoi = {
  _id?: string;
  eoiNo?: string;
  productName?: string;
  productDetails?: string;
  categoryId?: string;
  category_id?: string;
  category?: { _id?: string; categoryName?: string; category_name?: string };
  categoryName?: string;
  manufacturerName?: string;
  createdDate?: string;
  statusLabel?: string;
  productStatus?: number;
  product_status?: number;
  categoryEditable?: boolean;
  category_editable?: boolean;
  categoryChangeBlockReason?: string;
  category_change_block_reason?: string;
  urnWorkflowStatus?: number;
  urn_workflow_status?: number;
  urnStatus?: number;
  urn_status?: number;
  validTill?: string;
  valid_till?: string;
};

export type ApiUncertifiedUrn = {
  urnNo?: string;
  urn_number?: string;
  createdDate?: string;
  created_at?: string;
  urnStatus?: UncertifiedUrnStatus | number;
  urn_status?: number;
  status?: UncertifiedUrnStatus | number;
  totalEoi?: number;
  total_eoi?: number;
  hasCertifiedProducts?: boolean;
  has_certified_products?: boolean;
  certifiedProductCount?: number;
  certified_product_count?: number;
  rejectedProductCount?: number;
  rejected_product_count?: number;
  allowedTargets?: string[];
  allowed_targets?: string[];
  eois?: ApiUncertifiedEoi[];
};

export type ApiUncertifiedManufacturer = {
  manufacturer_id?: string;
  manufacturerId?: string;
  manufacturer_name?: string;
  manufacturerName?: string;
  total_urns?: number;
  totalUrns?: number;
  total_eois?: number;
  totalEois?: number;
  urns?: ApiUncertifiedUrn[];
};

export type AdminProductsListResponse = {
  success?: boolean;
  message?: string;
  data?: unknown[];
  total?: number;
  page?: number;
  limit?: number;
};

export function urnExpandKey(manufacturerId: string, urn: string): string {
  const m = manufacturerId.trim() || "unknown-mfr";
  const u = urn.trim() || "unknown-urn";
  return `${m}::${u}`;
}

/** Unique React key for flat URN list rows when API omits or duplicates urnNo. */
export function stableUrnListRowKey(urn: string, index: number): string {
  const u = urn.trim();
  if (u && u !== "-") return `urn-${u}`;
  return `urn-row-${index}`;
}

/** React keys and expand state — never use blank ids (API may send manufacturer_id: ""). */
function slugifyManufacturerName(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "unknown-manufacturer";
}

function stableManufacturerId(rawId: string, name: string, index: number): string {
  const trimmedId = rawId.trim();
  if (trimmedId) return trimmedId;
  return `mfr-${slugifyManufacturerName(name)}-${index}`;
}

function stableEoiReactKey(productMongoId: string, eoiNo: string, index: number): string {
  if (productMongoId) return productMongoId;
  const no = eoiNo.trim();
  if (no && no !== "-") return `eoi-${no}-${index}`;
  return `eoi-row-${index}`;
}

export function normalizeManufacturersList(manufacturers: UncertifiedManufacturer[]): UncertifiedManufacturer[] {
  const seen = new Set<string>();
  return manufacturers.map((mfr, mIdx) => {
    let id = stableManufacturerId(mfr.id, mfr.name, mIdx);
    while (seen.has(id)) {
      id = `${id}-${mIdx}`;
    }
    seen.add(id);
    return {
      ...mfr,
      id,
      urns: mfr.urns.map((urn, uIdx) => ({
        ...urn,
        eois: urn.eois.map((eoi, eIdx) => ({
          ...eoi,
          id: stableEoiReactKey(
            eoi.productMongoId,
            eoi.eoiNumber,
            mIdx * 10000 + uIdx * 100 + eIdx
          ),
        })),
      })),
    };
  });
}

export function parseUrnExpandKey(key: string): { manufacturerId: string; urn: string } | null {
  const idx = key.indexOf("::");
  if (idx <= 0) return null;
  return { manufacturerId: key.slice(0, idx), urn: key.slice(idx + 2) };
}

function readApiString(source: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = source[key];
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return "";
}

function firstPlantObject(raw: Record<string, unknown>): Record<string, unknown> | null {
  const plants = raw.plants ?? raw.plantDetails ?? raw.plant_details;
  if (!Array.isArray(plants) || plants.length === 0) return null;
  const p = plants[0];
  return p && typeof p === "object" ? (p as Record<string, unknown>) : null;
}

function nestedAddressBlock(plant: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!plant) return null;
  const addr = plant.address ?? plant.plantAddress ?? plant.locationAddress ?? plant.vendorAddress;
  return addr && typeof addr === "object" ? (addr as Record<string, unknown>) : null;
}

function readEoiContactFields(raw: Record<string, unknown>): {
  phone: string;
  email: string;
  location: string;
  state: string;
  city: string;
} {
  const plant = firstPlantObject(raw);
  const addr = nestedAddressBlock(plant);
  const vendor =
    raw.vendor && typeof raw.vendor === "object" && !Array.isArray(raw.vendor)
      ? (raw.vendor as Record<string, unknown>)
      : null;
  const vendorDetails =
    raw.vendor_details && typeof raw.vendor_details === "object" && !Array.isArray(raw.vendor_details)
      ? (raw.vendor_details as Record<string, unknown>)
      : raw.vendorDetails && typeof raw.vendorDetails === "object" && !Array.isArray(raw.vendorDetails)
        ? (raw.vendorDetails as Record<string, unknown>)
        : null;
  const manufacturer =
    raw.manufacturer && typeof raw.manufacturer === "object" && !Array.isArray(raw.manufacturer)
      ? (raw.manufacturer as Record<string, unknown>)
      : null;

  let phone = readApiString(raw, "phone", "mobile", "contactNumber", "vendorPhone", "contactPhone", "phoneNumber");
  if (!phone && vendor) {
    phone = readApiString(vendor, "phone", "mobile", "vendorPhone", "vendor_phone", "contactNumber", "contactPhone");
  }
  if (!phone && vendorDetails) {
    phone = readApiString(vendorDetails, "phone", "mobile", "vendorPhone", "vendor_phone", "contactNumber", "contactPhone");
  }
  if (!phone && manufacturer) {
    phone = readApiString(manufacturer, "phone", "mobile", "vendorPhone", "vendor_phone", "contactNumber");
  }
  if (!phone && plant) phone = readApiString(plant, "phone", "mobile", "contactNumber", "plantPhone");

  let email = readApiString(raw, "email", "vendorEmail", "contactEmail");
  if (!email && vendor) {
    email = readApiString(vendor, "email", "vendorEmail", "vendor_email", "contactEmail", "contact_email");
  }
  if (!email && vendorDetails) {
    email = readApiString(vendorDetails, "email", "vendorEmail", "vendor_email", "contactEmail", "contact_email");
  }
  if (!email && manufacturer) {
    email = readApiString(manufacturer, "email", "vendorEmail", "vendor_email", "contactEmail");
  }
  if (!email && plant) email = readApiString(plant, "email", "plantEmail", "contactEmail");

  let location = readApiString(
    raw,
    "location",
    "address",
    "plantLocation",
    "fullAddress",
    "vendorAddress",
    "streetAddress",
  );
  if (!location && plant) {
    location = readApiString(plant, "location", "address", "plantLocation", "plantAddress", "streetAddress");
  }
  if (!location && addr) {
    location = readApiString(addr, "line1", "line2", "street", "addressLine1", "address", "fullAddress");
  }

  let state = readApiString(raw, "state", "stateName", "state_name", "plantState", "province", "region");
  if (!state && plant) {
    state = readApiString(plant, "state", "stateName", "state_name", "plantState", "province");
  }
  if (!state && addr) state = readApiString(addr, "state", "stateName", "state_name", "province", "region");

  let city = readApiString(raw, "city", "plantCity", "town");
  if (!city && plant) city = readApiString(plant, "city", "plantCity", "town");
  if (!city && addr) city = readApiString(addr, "city", "town");

  return { phone, email, location, state, city };
}

export function formatAdminListDate(value?: string): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Map list API EOI status to match admin export column **Product Status Label** (`statusLabel`).
 * Unknown labels (e.g. `"Submitted"`) were previously forced to `Pending`, which broke the
 * un-certified **Submitted** filter while export still showed those rows.
 */
export function normalizeEoiStatusFromApi(raw: Record<string, unknown>): UncertifiedEoiStatus {
  const psRaw = raw.productStatus ?? raw.product_status;
  const ps = typeof psRaw === "number" ? psRaw : Number(psRaw);
  if (Number.isFinite(ps)) {
    if (ps === 0) return "Pending";
    if (ps === 1) return "Submitted";
    if (ps === 2) return "Certified";
    if (ps === 3) return "Rejected";
    if (ps === 4) return "Expired";
  }

  const label = readApiString(raw, "statusLabel", "status_label", "productStatusLabel").toLowerCase();
  if (label === "pending") return "Pending";
  if (label === "expired" || label.includes("expir")) return "Expired";
  if (label === "certified" || label.includes("certif")) return "Certified";
  if (label === "approved") return "Certified";
  if (label === "rejected") return "Rejected";
  if (label === "submitted" || label.includes("submit")) return "Submitted";

  return "Pending";
}

function mapApiEoiToRow(e: ApiUncertifiedEoi, index = 0, urnStatusCode: number | null = null): UncertifiedEoi {
  const raw = e as ApiUncertifiedEoi & Record<string, unknown>;
  const productName = readApiString(raw, "productName", "product_name");
  const productDetails = readApiString(raw, "productDetails", "product_details");
  const eoiNumber = readApiString(raw, "eoiNo", "eoi_no") || "-";
  const productApiId = readProductIdForAdminMutation(raw);
  const productMongoId = readMongoProductIdFromApiRow(raw) || productApiId;
  const nestedCategory =
    raw.category && typeof raw.category === "object"
      ? (raw.category as Record<string, unknown>)
      : null;
  const categoryIdFromApi = readApiString(raw, "categoryId", "category_id");
  const categoryMongoId = isValidMongoObjectId(categoryIdFromApi)
    ? categoryIdFromApi.trim()
    : nestedCategory
      ? readMongoProductIdFromApiRow(nestedCategory)
      : "";
  const sectorIdRaw = readApiString(raw, "sectorId", "sector_id", "sectorID");
  const sectorId = sectorIdRaw.trim();
  const categoryLabel =
    readApiString(raw, "categoryName", "category_name") ||
    (nestedCategory
      ? readApiString(nestedCategory, "categoryName", "category_name")
      : "");
  const contact = readEoiContactFields(raw);
  const categoryFields = parseEoiCategoryFieldsFromApi(raw, urnStatusCode);
  return {
    id: stableEoiReactKey(productMongoId || productApiId, eoiNumber, index),
    productMongoId,
    productApiId,
    categoryMongoId,
    sectorId,
    sector: readApiString(raw, "sectorName", "sector_name", "sector", "sectorTitle"),
    eoiNumber,
    clientName: readApiString(raw, "manufacturerName", "manufacturer_name") || "-",
    productName: productName || "-",
    productDetails,
    category: categoryLabel || "-",
    date: formatAdminListDate(e.createdDate),
    status: normalizeEoiStatusFromApi(raw),
    productStatusCode: parseProductStatusCode(raw),
    categoryEditable: categoryFields.categoryEditable,
    categoryChangeBlockReason: categoryFields.categoryChangeBlockReason,
    urnWorkflowStatus: categoryFields.urnWorkflowStatus,
    phone: contact.phone,
    email: contact.email,
    location: contact.location,
    state: contact.state,
    city: contact.city,
    validTill: readApiString(
      raw,
      "validTill",
      "valid_till",
      "validtillDate",
      "validtill_date",
      "valid_till_date"
    ),
    productImage: normalizeStoredProductImagePath(
      readApiString(
        raw,
        "productImage",
        "product_image",
        "productImageUrl",
        "product_image_url"
      )
    ),
  };
}

/**
 * Map list API URN status to `UncertifiedUrnStatus`.
 * APIs / exports often use **"Submitted"** for registered-but-uncertified URNs; the admin UI
 * "Submitted" filter matches `Active` (see un-certified page client filter + `urnStatusLabels`).
 */
export function normalizeUrnStatusFromApi(statusRaw: unknown): UncertifiedUrnStatus {
  // Backend may send numeric codes (0=pending, 1=submitted/active) or string labels.
  const n = typeof statusRaw === "number" ? statusRaw : Number(statusRaw);
  if (Number.isFinite(n)) {
    if (n === 1) return "Submitted";
    if (n === 0) return "Pending";
    if (n === 2) return "Certified";
    if (n === 3) return "Rejected";
    if (n === 4) return "Expired";
  }

  const s = String(statusRaw ?? "").trim().toLowerCase();
  if (s === "active") return "Submitted";
  if (s === "submitted") return "Submitted";
  if (s === "certified" || s.includes("certif")) return "Certified";
  if (s === "rejected" || s.includes("reject")) return "Rejected";
  if (s === "expired" || s.includes("expir")) return "Expired";
  if (s === "inactive") return "Inactive";
  if (s === "pending") return "Pending";
  return "Pending";
}

function parseRejectedAllowedTargets(raw: unknown): RejectedRestoreTarget[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const targets = raw
    .map((t) => String(t).trim().toLowerCase())
    .filter((t): t is RejectedRestoreTarget => t === "uncertified" || t === "certified");
  return targets.length > 0 ? targets : undefined;
}

function readOptionalBoolean(raw: Record<string, unknown>, ...keys: string[]): boolean | undefined {
  for (const key of keys) {
    const value = raw[key];
    if (value === true || value === false) return value;
  }
  return undefined;
}

function mapApiUrnToRow(u: ApiUncertifiedUrn): UncertifiedUrn {
  const raw = u as ApiUncertifiedUrn & Record<string, unknown>;
  const urn = readApiString(raw, "urnNo", "urn_number", "urnNo") || "-";
  const createdIso = readApiString(raw, "createdDate", "created_at");
  const urnStatusRaw = u.urnStatus ?? raw.urn_status ?? u.status;
  const urnStatusCode = parseUrnStatusCode(urnStatusRaw);
  const eois = (Array.isArray(u.eois) ? u.eois : []).map((e, i) => mapApiEoiToRow(e, i, urnStatusCode));
  const statusFromApi = normalizeUrnStatusFromApi(urnStatusRaw);
  const eoiStatuses = new Set(eois.map((e) => e.status));
  const status =
    eoiStatuses.size === 1
      ? (() => {
          const only = eois[0]?.status;
          if (only === "Certified" || only === "Rejected" || only === "Expired") {
            return only;
          }
          return statusFromApi;
        })()
      : statusFromApi;
  const hasCertifiedProducts = readOptionalBoolean(
    raw,
    "hasCertifiedProducts",
    "has_certified_products"
  );
  const certifiedProductCount = Number(
    raw.certifiedProductCount ?? raw.certified_product_count
  );
  const rejectedProductCount = Number(raw.rejectedProductCount ?? raw.rejected_product_count);
  const allowedTargets =
    parseRejectedAllowedTargets(raw.allowedTargets) ??
    parseRejectedAllowedTargets(raw.allowed_targets);
  return {
    urn,
    createdDate: formatAdminListDate(createdIso),
    createdDateIso: createdIso,
    status,
    urnStatusCode,
    totalEoi: Number(u.totalEoi ?? u.total_eoi ?? eois.length) || eois.length,
    eois,
    ...(hasCertifiedProducts !== undefined ? { hasCertifiedProducts } : {}),
    ...(Number.isFinite(certifiedProductCount) && certifiedProductCount > 0
      ? { certifiedProductCount }
      : certifiedProductCount === 0
        ? { certifiedProductCount: 0 }
        : {}),
    ...(Number.isFinite(rejectedProductCount) && rejectedProductCount >= 0
      ? { rejectedProductCount }
      : {}),
    ...(allowedTargets ? { allowedTargets } : {}),
  };
}

function isManufacturerGroupedItem(item: unknown): item is ApiUncertifiedManufacturer {
  if (!item || typeof item !== "object") return false;
  const raw = item as Record<string, unknown>;
  const hasMfrField = raw.manufacturer_id != null || raw.manufacturerId != null;
  const hasMfrName = readApiString(raw, "manufacturer_name", "manufacturerName").length > 0;
  return (hasMfrField || hasMfrName) && Array.isArray(raw.urns);
}

function isUrnGroupedItem(item: unknown): item is ApiUncertifiedUrn {
  if (!item || typeof item !== "object") return false;
  const raw = item as Record<string, unknown>;
  return typeof (raw.urnNo ?? raw.urn_number) === "string";
}

function mapApiManufacturerToRow(m: ApiUncertifiedManufacturer, index: number): UncertifiedManufacturer {
  const raw = m as ApiUncertifiedManufacturer & Record<string, unknown>;
  const name = readApiString(raw, "manufacturer_name", "manufacturerName") || "Unknown Manufacturer";
  const id = stableManufacturerId(readApiString(raw, "manufacturer_id", "manufacturerId"), name, index);
  const urns = (Array.isArray(m.urns) ? m.urns : []).map(mapApiUrnToRow);
  const totalEois =
    Number(raw.total_eois ?? raw.totalEois) ||
    urns.reduce((sum, u) => sum + u.eois.length, 0);

  return {
    id,
    name,
    totalUrns: Number(raw.total_urns ?? raw.totalUrns ?? urns.length) || urns.length,
    totalEois,
    urns,
  };
}

/** Group legacy URN-only list by manufacturer name (from EOI clientName). */
export function groupUrnsByManufacturer(urns: UncertifiedUrn[]): UncertifiedManufacturer[] {
  const map = new Map<string, UncertifiedManufacturer>();
  let fallbackIndex = 0;

  for (const urn of urns) {
    const firstEoi = urn.eois[0];
    const rawName = firstEoi?.clientName?.trim();
    const name = rawName && rawName !== "-" ? rawName : "Unknown Manufacturer";
    const slug = slugifyManufacturerName(name);

    let group = map.get(slug);
    if (!group) {
      group = {
        id: stableManufacturerId("", name, fallbackIndex++),
        name,
        totalUrns: 0,
        totalEois: 0,
        urns: [],
      };
      map.set(slug, group);
    }
    group.urns.push(urn);
    group.totalUrns = group.urns.length;
    group.totalEois += urn.eois.length;
  }

  return normalizeManufacturersList(Array.from(map.values()));
}

/** Expired list API rows may still carry certified `urnStatus`; force UI labels for this tab. */
export function applyExpiredListStatusLabels(
  manufacturers: UncertifiedManufacturer[]
): UncertifiedManufacturer[] {
  return manufacturers.map((mfr) => ({
    ...mfr,
    urns: mfr.urns.map((urn) => ({
      ...urn,
      status: "Expired",
      eois: urn.eois.map((eoi) => ({ ...eoi, status: "Expired" })),
    })),
  }));
}

export function parseAdminProductsListResponse(raw: AdminProductsListResponse): {
  manufacturers: UncertifiedManufacturer[];
  total: number;
  page: number;
  limit: number;
  groupedByManufacturer: boolean;
} {
  const items = Array.isArray(raw.data) ? raw.data : [];

  if (items.length > 0 && isManufacturerGroupedItem(items[0])) {
    const manufacturers = normalizeManufacturersList(
      items.filter(isManufacturerGroupedItem).map((item, i) => mapApiManufacturerToRow(item, i))
    );
    return {
      manufacturers,
      total: Number(raw.total ?? manufacturers.length ?? 0),
      page: Number(raw.page ?? 1),
      limit: Number(raw.limit ?? 10),
      groupedByManufacturer: true,
    };
  }

  const urns = items.filter(isUrnGroupedItem).map(mapApiUrnToRow);
  const manufacturers = groupUrnsByManufacturer(urns);

  return {
    manufacturers,
    total: Number(raw.total ?? manufacturers.length ?? 0),
    page: Number(raw.page ?? 1),
    limit: Number(raw.limit ?? 10),
    groupedByManufacturer: false,
  };
}

export function findEoiInManufacturers(
  manufacturers: UncertifiedManufacturer[],
  manufacturerId: string,
  urn: string,
  eoiId: string
): UncertifiedEoi | undefined {
  const mfr = manufacturers.find((m) => m.id === manufacturerId);
  const urnRow = mfr?.urns.find((u) => u.urn === urn);
  return urnRow?.eois.find((e) => e.id === eoiId);
}
