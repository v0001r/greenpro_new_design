import {
  type AdminProductsListResponse,
  type UncertifiedEoi,
  type UncertifiedManufacturer,
  normalizeEoiStatusFromApi,
  parseAdminProductsListResponse,
} from "@/lib/adminProductsList";
import {
  EMPTY_CERTIFIED_LIST_FILTERS,
  buildCertifiedListPayload,
} from "@/lib/certifiedProductsListFilters";
import { api } from "@/lib/api";
import { adminProductDetailsByUrnPath } from "@/lib/uncertifiedProductWorkflow";
import { isValidMongoObjectId } from "@/lib/productMongoId";
import { getManufacturerById, listManufacturers } from "@/lib/manufacturerApi";
import {
  extractEoiDrawerDetails,
  normalizeProductDetailsPayload,
  pickMongoId,
} from "@/lib/urnProductDetailsNormalize";

export type AdminEoiViewFallback = {
  requestId?: string;
  productName?: string;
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

export type AdminEoiViewRecord = UncertifiedEoi & {
  urn: string;
  manufacturerName?: string;
  manufacturerMongoId?: string;
};

function normalizeMatchKey(value: string): string {
  return value.trim().toLowerCase();
}

function isPlaceholderText(value: string): boolean {
  const v = value.trim();
  if (!v || v === "-" || v === "—") return true;
  const normalized = v.toLowerCase();
  return normalized === "n/a" || normalized === "na" || normalized === "null";
}

function readText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string") {
      const v = value.trim();
      if (isPlaceholderText(v)) continue;
      return v;
    }
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function vendorProductDetailsByUrnPath(urnNo: string): string {
  return `/products/details/${encodeURIComponent(urnNo.trim())}`;
}

function findEoiInManufacturers(
  manufacturers: UncertifiedManufacturer[],
  urn: string,
  eoiNo: string,
): { manufacturer: UncertifiedManufacturer; eoi: UncertifiedEoi } | null {
  const urnKey = normalizeMatchKey(urn);
  const eoiKey = normalizeMatchKey(eoiNo);

  if (urnKey && eoiKey) {
    for (const manufacturer of manufacturers) {
      for (const urnRow of manufacturer.urns) {
        if (normalizeMatchKey(urnRow.urn) !== urnKey) continue;
        const eoi = urnRow.eois.find((row) => normalizeMatchKey(row.eoiNumber) === eoiKey);
        if (eoi) return { manufacturer, eoi };
      }
    }
  }

  if (eoiKey) {
    for (const manufacturer of manufacturers) {
      for (const urnRow of manufacturer.urns) {
        const eoi = urnRow.eois.find((row) => normalizeMatchKey(row.eoiNumber) === eoiKey);
        if (eoi) return { manufacturer, eoi };
      }
    }
  }

  if (urnKey) {
    for (const manufacturer of manufacturers) {
      const urnRow = manufacturer.urns.find((row) => normalizeMatchKey(row.urn) === urnKey);
      const eoi = urnRow?.eois[0];
      if (eoi) return { manufacturer, eoi };
    }
  }

  return null;
}

function buildEoiViewFromUrnDetails(
  apiPayload: unknown,
  urn: string,
  eoiNo: string,
  fallback?: AdminEoiViewFallback,
): AdminEoiViewRecord | null {
  const items = normalizeProductDetailsPayload(apiPayload);
  if (items.length === 0) return null;

  const drawer = extractEoiDrawerDetails(apiPayload, eoiNo);
  const eoiKey = normalizeMatchKey(eoiNo);
  const item =
    (eoiKey
      ? items.find((row) => normalizeMatchKey(String(row.product_details?.eoiNo ?? "")) === eoiKey)
      : undefined) ?? items[0];
  const pd = (item?.product_details ?? {}) as Record<string, unknown>;
  const categoryRec = (item?.category ?? {}) as Record<string, unknown>;
  const rec = (item ?? {}) as Record<string, unknown>;
  const manufacturerRec = (item?.manufacturer ?? null) as Record<string, unknown> | null;
  const vendorRec = (item?.vendor ?? null) as Record<string, unknown> | null;

  const statusCode = Number(pd.productStatus ?? rec.productStatus ?? rec.status ?? NaN);
  const status = normalizeEoiStatusFromApi({
    productStatus: pd.productStatus ?? rec.productStatus,
    product_status: pd.product_status ?? rec.product_status,
    statusLabel: pd.statusLabel ?? rec.statusLabel ?? pd.status_label ?? rec.status_label,
  });

  return {
    id: `${fallback?.requestId ?? urn}-eoi-view`,
    productMongoId: readText(pd._id, pd.productId, rec._id),
    productApiId: readText(pd._id, pd.productId, rec._id),
    categoryMongoId: readText(categoryRec._id, rec.categoryId, rec.category_id),
    sectorId: readText(rec.sectorId, rec.sector_id),
    sector: drawer.sector,
    eoiNumber: eoiNo || readText(pd.eoiNo, rec.eoiNo) || "-",
    clientName: drawer.clientName || "-",
    productName: drawer.productName || fallback?.productName || "-",
    productDetails: drawer.productDetails,
    category: drawer.category || "-",
    date: drawer.date || "-",
    status,
    productStatusCode: Number.isFinite(statusCode) ? statusCode : null,
    categoryEditable: false,
    categoryChangeBlockReason: null,
    urnWorkflowStatus: null,
    phone: drawer.contact.phone,
    email: drawer.contact.email,
    location: drawer.contact.location,
    state: drawer.contact.state,
    city: drawer.contact.city,
    validTill: readText(pd.validTill, rec.validTill),
    productImage: readText(pd.productImage, rec.productImage),
    urn,
    manufacturerName: drawer.manufacturerName || undefined,
    manufacturerMongoId:
      pickMongoId(
        manufacturerRec?._id,
        manufacturerRec?.id,
        vendorRec?._id,
        vendorRec?.id,
        vendorRec?.vendorId,
        rec.manufacturerId,
        rec.manufacturer_id,
        rec.vendorId,
        rec.vendor_id,
      ) || undefined,
  };
}

function buildMinimalEoiView(
  urn: string,
  eoiNo: string,
  fallback?: AdminEoiViewFallback,
): AdminEoiViewRecord {
  return {
    id: `${fallback?.requestId ?? urn}-eoi-view`,
    productMongoId: "",
    productApiId: "",
    categoryMongoId: "",
    sectorId: "",
    sector: fallback?.sector ?? "",
    eoiNumber: eoiNo || "-",
    clientName: fallback?.clientName ?? "",
    productName: fallback?.productName || "-",
    productDetails: fallback?.productDetails ?? "",
    category: fallback?.category ?? "",
    date: "",
    status: "Pending",
    productStatusCode: null,
    categoryEditable: false,
    categoryChangeBlockReason: null,
    urnWorkflowStatus: null,
    phone: fallback?.phone ?? "",
    email: fallback?.email ?? "",
    location: fallback?.location ?? "",
    state: fallback?.state ?? "",
    city: fallback?.city ?? "",
    validTill: "",
    productImage: "",
    urn,
    manufacturerName: fallback?.manufacturerName,
  };
}

function hasSubstantiveEoiData(view: AdminEoiViewRecord): boolean {
  return Boolean(
    readText(
      view.phone,
      view.email,
      view.location,
      view.state,
      view.city,
      view.productDetails,
      view.category,
      view.sector,
      view.clientName,
      view.manufacturerName,
      view.date,
    ),
  );
}

function mergeEoiView(base: AdminEoiViewRecord, patch: AdminEoiViewRecord): AdminEoiViewRecord {
  const pick = (next: string | undefined, prev: string | undefined) =>
    readText(next) || readText(prev) || "";

  return {
    ...base,
    ...patch,
    productMongoId: pick(patch.productMongoId, base.productMongoId),
    productApiId: pick(patch.productApiId, base.productApiId),
    categoryMongoId: pick(patch.categoryMongoId, base.categoryMongoId),
    sectorId: pick(patch.sectorId, base.sectorId),
    sector: pick(patch.sector, base.sector),
    eoiNumber: pick(patch.eoiNumber, base.eoiNumber) || base.eoiNumber,
    clientName: pick(patch.clientName, base.clientName) || "-",
    productName: pick(patch.productName, base.productName) || "-",
    productDetails: pick(patch.productDetails, base.productDetails),
    category: pick(patch.category, base.category) || "-",
    date: pick(patch.date, base.date) || "-",
    phone: pick(patch.phone, base.phone),
    email: pick(patch.email, base.email),
    location: pick(patch.location, base.location),
    state: pick(patch.state, base.state),
    city: pick(patch.city, base.city),
    validTill: pick(patch.validTill, base.validTill),
    productImage: pick(patch.productImage, base.productImage),
    manufacturerName: readText(patch.manufacturerName, base.manufacturerName) || undefined,
    manufacturerMongoId: readText(patch.manufacturerMongoId, base.manufacturerMongoId) || undefined,
    urn: base.urn || patch.urn,
    status: patch.status || base.status,
    productStatusCode: patch.productStatusCode ?? base.productStatusCode,
  };
}

async function fetchEoiViewFromUrnDetailsPaths(
  urn: string,
  eoiNo: string,
  fallback?: AdminEoiViewFallback,
): Promise<AdminEoiViewRecord | null> {
  const paths = [
    adminProductDetailsByUrnPath(urn),
    `/admin/products/details/${encodeURIComponent(urn)}`,
    vendorProductDetailsByUrnPath(urn),
    `/api/products/details/${encodeURIComponent(urn)}`,
  ];

  let merged: AdminEoiViewRecord | null = null;
  for (const path of paths) {
    try {
      const { data } = await api.get<unknown>(path, { params: { _ts: Date.now() } });
      const fromDetails = buildEoiViewFromUrnDetails(data, urn, eoiNo, fallback);
      if (!fromDetails) continue;
      merged = merged ? mergeEoiView(merged, fromDetails) : fromDetails;
      if (readText(fromDetails.phone, fromDetails.email)) break;
    } catch {
      /* try next path */
    }
  }

  return merged;
}

async function fetchEoiViewFromCertifiedList(
  urn: string,
  eoiNo: string,
  productName?: string,
): Promise<{ manufacturer: UncertifiedManufacturer; eoi: UncertifiedEoi } | null> {
  const searchTerms = [urn.trim(), eoiNo.trim(), productName?.trim() ?? ""].filter(Boolean);
  const seen = new Set<string>();

  for (const search of searchTerms) {
    const key = normalizeMatchKey(search);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    try {
      const listPayload = buildCertifiedListPayload(EMPTY_CERTIFIED_LIST_FILTERS, 1, 200, search);
      const { data: listRaw } = await api.post<AdminProductsListResponse>(
        "/api/admin/products/list",
        listPayload,
      );
      if (listRaw?.success === false) continue;
      const parsed = parseAdminProductsListResponse(listRaw);
      const match = findEoiInManufacturers(parsed.manufacturers, urn, eoiNo);
      if (match) return match;
    } catch {
      /* try next search term */
    }
  }

  return null;
}

async function resolveManufacturerContact(
  manufacturerMongoId?: string,
  manufacturerName?: string,
): Promise<{ phone: string; email: string }> {
  const empty = { phone: "", email: "" };

  if (manufacturerMongoId && isValidMongoObjectId(manufacturerMongoId)) {
    try {
      const mfr = await getManufacturerById(manufacturerMongoId);
      const phone = readText(mfr.vendor_phone);
      const email = readText(mfr.vendor_email);
      if (phone || email) return { phone, email };
    } catch {
      /* try name search */
    }
  }

  const name = readText(manufacturerName);
  if (!name) return empty;

  try {
    const res = await listManufacturers({ page: 1, limit: 25, search: name });
    const rows = res.data ?? [];
    const nameKey = normalizeMatchKey(name);
    const match =
      rows.find((row) => normalizeMatchKey(row.manufacturerName) === nameKey) ?? rows[0];
    if (!match) return empty;
    return {
      phone: readText(match.vendor_phone),
      email: readText(match.vendor_email),
    };
  } catch {
    return empty;
  }
}

async function enrichEoiContactFromManufacturerRegistry(
  view: AdminEoiViewRecord,
): Promise<AdminEoiViewRecord> {
  if (readText(view.phone) && readText(view.email)) return view;

  const fromRegistry = await resolveManufacturerContact(
    view.manufacturerMongoId,
    view.manufacturerName || (view.clientName !== "-" ? view.clientName : ""),
  );

  return {
    ...view,
    phone: readText(view.phone) || fromRegistry.phone,
    email: readText(view.email) || fromRegistry.email,
  };
}

/** Load certified EOI details for the admin view drawer (URN details, then certified list). */
export async function fetchAdminEoiViewDetails(
  urn: string,
  eoiNo: string,
  fallback?: AdminEoiViewFallback,
): Promise<AdminEoiViewRecord> {
  let result = buildMinimalEoiView(urn, eoiNo, fallback);

  const fromDetails = await fetchEoiViewFromUrnDetailsPaths(urn, eoiNo, fallback);
  if (fromDetails) {
    result = mergeEoiView(result, fromDetails);
  }

  // Certified list often carries vendor phone/email even when URN details omit them.
  const fromList = await fetchEoiViewFromCertifiedList(urn, eoiNo, fallback?.productName);
  if (fromList) {
    result = mergeEoiView(result, {
      ...fromList.eoi,
      urn,
      manufacturerName: fromList.manufacturer.name || fromList.eoi.clientName || undefined,
      manufacturerMongoId: isValidMongoObjectId(fromList.manufacturer.id)
        ? fromList.manufacturer.id
        : result.manufacturerMongoId,
    });
  }

  return enrichEoiContactFromManufacturerRegistry(result);
}
