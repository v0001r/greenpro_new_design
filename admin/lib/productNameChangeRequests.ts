import { api } from "@/lib/api";

export type RequestStatus = "pending" | "approved" | "rejected";

export type ProductNameChangeRequestRow = {
  requestId: string;
  urnNo: string;
  eoiNo: string;
  currentName: string;
  requestedName: string;
  reason: string;
  status: RequestStatus;
  createdDate: string;
  adminRemarks: string;
  phone?: string;
  email?: string;
  location?: string;
  state?: string;
  city?: string;
  productDetails?: string;
  category?: string;
  sector?: string;
  clientName?: string;
  manufacturerName?: string;
};

type ListApiBody = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

function toText(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "object") {
    const record = v as Record<string, unknown>;
    if (typeof record.$oid === "string") return record.$oid.trim();
    if (typeof (v as { toHexString?: () => string }).toHexString === "function") {
      return (v as { toHexString: () => string }).toHexString().trim();
    }
    const serialized = String(v).trim();
    if (serialized && serialized !== "[object Object]") return serialized;
    return "";
  }
  return String(v).trim();
}

function toRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

function pickText(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = toText(row[key]);
    if (value) return value;
  }
  const nested = [row.product, row.productDetails, row.product_details]
    .map(toRecord)
    .filter((record) => Object.keys(record).length > 0);
  for (const record of nested) {
    for (const key of keys) {
      const value = toText(record[key]);
      if (value) return value;
    }
  }
  return "";
}

/** Normalize search text: unicode-safe, collapsed whitespace, case-insensitive. */
export function normalizeProductRequestSearchText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF\u00a0]/g, " ")
    .trim()
    .toLowerCase()
    .replace(/[\s\u2000-\u200b\u202f\u205f\u3000]+/g, " ");
}

/** Search URN, EOI, current name, and new product name (not reason/status). */
export function matchesProductNameChangeRequestSearch(
  row: ProductNameChangeRequestRow,
  query: string
): boolean {
  const normalizedQuery = normalizeProductRequestSearchText(query);
  if (!normalizedQuery) return true;

  const normalizedFields = [row.urnNo, row.eoiNo, row.currentName, row.requestedName].map((field) =>
    normalizeProductRequestSearchText(field)
  );

  if (normalizedFields.some((field) => field.includes(normalizedQuery))) {
    return true;
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    const combined = normalizedFields.join(" ");
    return tokens.every((token) => combined.includes(token));
  }

  return false;
}

function toStatus(v: unknown): RequestStatus {
  const s = toText(v).toLowerCase();
  if (s === "approved" || s === "rejected") return s;
  return "pending";
}

function pickRows(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== "object") return [];
  const o = raw as Record<string, unknown>;
  const data = o.data;
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    const inner = d.rows ?? d.items ?? d.requests ?? d.data;
    if (Array.isArray(inner)) return inner;
  }
  return [];
}

function mapRow(raw: unknown): ProductNameChangeRequestRow {
  const row = (raw ?? {}) as Record<string, unknown>;
  const vendor = toRecord(row.vendor) ?? toRecord(row.vendorDetails) ?? toRecord(row.vendor_details);
  const product = toRecord(row.product) ?? toRecord(row.productDetails) ?? toRecord(row.product_details);
  const manufacturer = toRecord(row.manufacturer) ?? toRecord(row.manufacturing_details);
  const plant = Array.isArray(row.plants) ? toRecord(row.plants[0]) : toRecord(row.plant);

  return {
    requestId: toText(row.requestId ?? row.request_id ?? row.id ?? row._id),
    urnNo: toText(row.urnNo ?? row.urn_no ?? row.urn),
    eoiNo: toText(row.eoiNo ?? row.eoi_no ?? row.eoiNoValue ?? row.eoi),
    currentName: pickText(row, [
      "currentName",
      "current_name",
      "oldName",
      "old_name",
      "existingName",
      "existing_name",
      "productName",
      "product_name",
    ]),
    requestedName: pickText(row, [
      "requestedName",
      "requested_name",
      "newName",
      "new_name",
      "newProductName",
      "new_product_name",
    ]),
    reason: toText(row.reason),
    status: toStatus(row.status),
    createdDate: toText(
      row.createdDate ?? row.created_date ?? row.createdAt ?? row.created_at ?? row.date
    ),
    adminRemarks: toText(row.adminRemarks ?? row.admin_remarks ?? row.remarks),
    phone: pickText(row, ["phone", "mobile", "contactNumber"]) || pickText(vendor, ["phone", "mobile", "vendor_phone", "vendorPhone"]),
    email: pickText(row, ["email", "contactEmail"]) || pickText(vendor, ["email", "vendor_email", "vendorEmail"]),
    location:
      pickText(row, ["location", "address", "plantLocation"]) ||
      pickText(plant, ["plantLocation", "location", "plantName", "address"]) ||
      pickText(vendor, ["address", "location"]),
    state:
      pickText(row, ["state", "stateName"]) ||
      pickText(plant, ["state", "stateName", "state_name"]) ||
      pickText(vendor, ["state", "stateName", "state_name"]),
    city:
      pickText(row, ["city", "cityName"]) ||
      pickText(plant, ["city", "cityName", "city_name"]) ||
      pickText(vendor, ["city", "cityName", "city_name"]),
    productDetails:
      pickText(row, ["productDetails", "product_details", "description"]) ||
      pickText(product, ["productDetails", "product_details", "description"]),
    category:
      pickText(row, ["category", "categoryName", "category_name"]) ||
      pickText(toRecord(row.category), ["categoryName", "category_name", "name"]),
    sector: pickText(row, ["sector", "sectorName", "sector_name"]),
    clientName:
      pickText(row, ["clientName", "client_name", "vendorName", "vendor_name"]) ||
      pickText(vendor, ["vendorName", "contactPersonName", "companyName", "name"]),
    manufacturerName:
      pickText(row, ["manufacturerName", "manufacturer_name"]) ||
      pickText(manufacturer, ["manufacturerName", "manufacturer_name", "name", "companyName"]),
  };
}

export async function listProductNameChangeRequests(
  status?: RequestStatus
): Promise<ProductNameChangeRequestRow[]> {
  const params = status ? { status } : undefined;
  const response = await api.get<ListApiBody>("/api/admin/products/requests", { params });
  const body = response?.data as ListApiBody | undefined;
  if (body?.success === false) {
    throw new Error(body.message || "Failed to load requests");
  }
  return pickRows(body ?? response).map(mapRow).filter((r) => r.requestId);
}

export async function updateProductNameChangeRequestStatus(
  requestId: string,
  payload: { status: "approved" | "rejected"; adminRemarks?: string }
): Promise<{ success?: boolean; message?: string }> {
  return api.patch(`/api/admin/products/requests/${encodeURIComponent(requestId)}/status`, payload);
}
