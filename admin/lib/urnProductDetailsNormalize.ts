/**
 * Normalizes admin/vendor URN details API payloads into a consistent shape for UrnProcessDetail.
 * Handles snake_case root fields, `vendor_details`, single-object `data`, and `product_details_list`.
 */

export type NormalizedUrnVendor = {
  /** Manufacturer / vendor Mongo id for payments API (`vendorId`). */
  _id?: string;
  /** Legal / registered company name — never the contact person's name. */
  companyName?: string;
  /** Display label: company when known, otherwise contact name. */
  vendorName?: string;
  contactPersonName?: string;
  email?: string;
  phone?: string;
  stateName?: string;
  /** Vendor / registration city when not on plant row */
  cityName?: string;
};

export type NormalizedUrnPlant = {
  eoiNo?: string;
  plantName?: string;
  plantLocation?: string;
  city?: string;
  /** State / province — from `state`, `stateName`, etc. */
  state?: string;
};

export type NormalizedProductDetailsItem = {
  urnStatus?: number;
  product_details?: {
    productId?: number;
    eoiNo?: string;
    productName?: string;
    plantCount?: number;
    productStatus?: number;
    urnStatus?: number;
  } | null;
  category?: { categoryName?: string; [key: string]: unknown } | null;
  manufacturer?: { manufacturerName?: string; [key: string]: unknown } | null;
  vendor?: NormalizedUrnVendor | null;
  plants?: NormalizedUrnPlant[];
  payments?: Array<Record<string, unknown>>;
  [key: string]: unknown;
};

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function parseDetailProductId(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0 && Number.isInteger(raw)) {
    return raw;
  }
  if (typeof raw === "string" && raw.trim()) {
    const n = Number(raw.trim());
    if (Number.isFinite(n) && n > 0 && Number.isInteger(n)) return n;
  }
  return undefined;
}

function parseDetailProductStatus(raw: unknown): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string" && raw.trim()) {
    const n = Number(raw.trim());
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

/** ObjectId string from API root fields, nested vendor/manufacturer, or payment rows. */
export function pickMongoId(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    const rec = toRecord(value);
    if (!rec) continue;
    const nested = pickString(rec._id, rec.id, rec.$oid);
    if (nested) return nested;
  }
  return "";
}

function manufacturingDetailsRecord(source: Record<string, unknown>): Record<string, unknown> | null {
  return (
    toRecord(source.manufacturing_details) ??
    toRecord(source.manufacturingDetails) ??
    null
  );
}

/** API may send `manufacturer`, `manufacturing_details`, or root ids only. */
export function normalizeManufacturerFromSource(
  source: Record<string, unknown>
): { manufacturerName?: string; _id?: string; [key: string]: unknown } | null {
  const manufacturing = manufacturingDetailsRecord(source);
  const manufacturerRec = toRecord(source.manufacturer) ?? manufacturing;
  const manufacturerId = pickMongoId(
    manufacturerRec?._id,
    manufacturerRec?.id,
    manufacturerRec?.manufacturerId,
    manufacturing?._id,
    manufacturing?.id,
    source.manufacturerId,
    source.manufacturer_id,
    source.vendorId,
    source.vendor_id
  );
  const manufacturerName = pickString(
    manufacturerRec?.manufacturerName,
    manufacturerRec?.manufacturer_name,
    manufacturerRec?.name,
    manufacturing?.manufacturerName,
    manufacturing?.manufacturer_name,
    source.manufacturerName,
    source.manufacturer_name
  );

  if (!manufacturerId && !manufacturerName) return null;

  return {
    ...(manufacturerRec ?? manufacturing ?? {}),
    _id: manufacturerId || undefined,
    manufacturerName: manufacturerName || undefined,
  };
}

/** Vendor/manufacturer id for POST /payments (registration + certification). */
export function resolveUrnPaymentVendorId(
  items: NormalizedProductDetailsItem[],
  registrationPayments: Array<{ vendorId?: string }> = []
): string {
  const fromPayment = registrationPayments[0]?.vendorId;
  if (typeof fromPayment === "string" && fromPayment.trim()) return fromPayment.trim();

  const first = items[0];
  if (!first) return "";

  const row = first as Record<string, unknown>;
  const vendorRec = toRecord(first.vendor);
  const manufacturerRec = toRecord(first.manufacturer);
  const manufacturing = manufacturingDetailsRecord(row);

  return pickMongoId(
    vendorRec?._id,
    vendorRec?.id,
    vendorRec?.vendorId,
    manufacturerRec?._id,
    manufacturerRec?.id,
    manufacturerRec?.manufacturerId,
    manufacturing?._id,
    manufacturing?.id,
    row.vendorId,
    row.vendor_id,
    row.manufacturerId,
    row.manufacturer_id
  );
}

export function normalizeUrnVendorFields(source: Record<string, unknown>): NormalizedUrnVendor {
  const vendorObj = toRecord(source.vendor);
  const vendorDetails = toRecord(source.vendor_details) ?? toRecord(source.vendorDetails);
  const manufacturing = manufacturingDetailsRecord(source);
  const manufacturerRec = toRecord(source.manufacturer) ?? manufacturing;

  const companyName = pickString(
    vendorDetails?.companyName,
    vendorDetails?.company_name,
    vendorObj?.companyName,
    vendorObj?.company_name,
    source.companyName,
    source.company_name,
    manufacturerRec?.manufacturerName,
    manufacturerRec?.manufacturer_name,
    manufacturing?.manufacturerName,
    manufacturing?.manufacturer_name,
  );

  const contactName = pickString(
    vendorDetails?.name,
    vendorObj?.contactPersonName,
    vendorObj?.contact_person_name,
    vendorObj?.vendorName,
    source.vendor_name,
    source.vendorName,
    source.name
  );

  const vendorId = pickMongoId(
    vendorObj?._id,
    vendorObj?.id,
    vendorObj?.vendorId,
    vendorDetails?._id,
    vendorDetails?.vendorId,
    vendorDetails?.manufacturerId,
    manufacturing?._id,
    manufacturing?.id,
    source.vendorId,
    source.vendor_id,
    source.manufacturerId,
    source.manufacturer_id
  );

  return {
    _id: vendorId || undefined,
    companyName: companyName || undefined,
    vendorName: companyName || contactName,
    contactPersonName: contactName,
    email: pickString(
      vendorDetails?.email,
      vendorDetails?.vendorEmail,
      vendorDetails?.vendor_email,
      vendorDetails?.contactEmail,
      vendorDetails?.contact_email,
      vendorObj?.email,
      vendorObj?.vendorEmail,
      vendorObj?.vendor_email,
      source.vendor_email,
      source.vendorEmail,
      source.email_id,
      source.email
    ),
    phone: pickString(
      vendorDetails?.phone,
      vendorDetails?.mobile,
      vendorDetails?.vendorPhone,
      vendorDetails?.vendor_phone,
      vendorDetails?.phoneNumber,
      vendorDetails?.phone_number,
      vendorObj?.phone,
      vendorObj?.mobile,
      vendorObj?.vendorPhone,
      vendorObj?.vendor_phone,
      source.vendor_phone,
      source.vendorPhone,
      source.phone_number,
      source.phone,
      source.mobile
    ),
    stateName: pickString(
      vendorDetails?.stateName,
      vendorDetails?.state_name,
      vendorDetails?.state,
      vendorObj?.stateName,
      vendorObj?.state_name,
      source.stateName,
      source.state_name,
      source.state
    ),
    cityName: pickString(
      vendorDetails?.city,
      vendorDetails?.cityName,
      vendorDetails?.city_name,
      vendorObj?.city,
      vendorObj?.cityName,
      source.vendor_city,
      source.cityName,
      source.city
    ),
  };
}

function normalizePlantRow(raw: unknown): NormalizedUrnPlant | null {
  const rec = toRecord(raw);
  if (!rec) return null;
  const plantName = pickString(rec.plantName, rec.unitName, rec.name, rec.plant_name);
  const plantLocation = pickString(
    rec.plantLocation,
    rec.location,
    rec.plant_location,
    rec.address,
    rec.plantAddress,
    rec.streetAddress,
  );
  const city = pickString(rec.city, rec.plantCity, rec.town, rec.plant_city);
  const state = pickString(
    rec.state,
    rec.stateName,
    rec.state_name,
    rec.plantState,
    rec.plant_state,
    rec.province,
  );
  const eoiNo = pickString(rec.eoiNo, rec.eoi_no);
  if (!plantName && !plantLocation && !eoiNo && !city && !state) return null;
  return {
    eoiNo: eoiNo || undefined,
    plantName: plantName || undefined,
    plantLocation: plantLocation || undefined,
    city: city || undefined,
    state: state || undefined,
  };
}

function normalizePlants(source: Record<string, unknown>): NormalizedUrnPlant[] {
  const raw = source.plants ?? source.plantDetails ?? source.plant_details;
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizePlantRow).filter((p): p is NormalizedUrnPlant => p !== null);
}

export type UrnManufacturingUnitRow = {
  eoiNo: string;
  productName: string;
  plantName?: string;
  plantLocation?: string;
};

/** One row per unique plant — URN details may repeat shared `plants` on every product line. */
export function dedupeUrnManufacturingPlants(
  plants: UrnManufacturingUnitRow[],
): UrnManufacturingUnitRow[] {
  const seen = new Set<string>();
  const result: UrnManufacturingUnitRow[] = [];
  for (const plant of plants) {
    const key = [
      plant.eoiNo.trim().toLowerCase(),
      (plant.plantName ?? "").trim().toLowerCase(),
      (plant.plantLocation ?? "").trim().toLowerCase(),
    ].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(plant);
  }
  return result;
}

function extractSharedUrnContext(root: Record<string, unknown>): Record<string, unknown> {
  const inner = toRecord(root.data);
  const shared = { ...root, ...(inner ?? {}) };
  delete shared.data;
  delete shared.success;
  delete shared.message;
  delete shared.status;
  return shared;
}

function expandProductDetailsList(shared: Record<string, unknown>): unknown[] {
  const list = shared.product_details_list;
  if (!Array.isArray(list) || list.length === 0) return [];

  const context = { ...shared };
  delete context.product_details_list;

  return list.map((entry) => {
    const pd = toRecord(entry) ?? (typeof entry === "object" ? {} : { eoiNo: entry });
    return {
      ...context,
      product_details: pd,
    };
  });
}

function extractRawDetailRows(root: Record<string, unknown>): unknown[] {
  const inner = root.data;

  if (Array.isArray(inner)) return inner;
  if (Array.isArray(root.products)) return root.products;

  const innerRec = toRecord(inner);
  if (innerRec) {
    if (Array.isArray(innerRec.products)) return innerRec.products;
    if (Array.isArray(innerRec.items)) return innerRec.items;

    const fromList = expandProductDetailsList(innerRec);
    if (fromList.length > 0) return fromList;

    if (
      innerRec.product_details ||
      innerRec.plants ||
      innerRec.payments ||
      innerRec.vendor_details ||
      innerRec.manufacturing_details ||
      innerRec.manufacturingDetails
    ) {
      return [innerRec];
    }
  }

  const fromRootList = expandProductDetailsList(root);
  if (fromRootList.length > 0) return fromRootList;

  if (
    root.product_details ||
    root.plants ||
    root.payments ||
    root.vendor_details ||
    root.vendor_name ||
    root.manufacturing_details ||
    root.manufacturingDetails
  ) {
    return [root];
  }

  return [];
}

function isSharedDocumentArrayKey(key: string): boolean {
  return (
    key.endsWith("_documents") ||
    key.endsWith("_documents_bucket") ||
    key === "all_urn_product_documents"
  );
}

function mergeSharedDocumentArrays(
  item: Record<string, unknown>,
  shared: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...item };
  for (const [key, value] of Object.entries(shared)) {
    if (!isSharedDocumentArrayKey(key) || !Array.isArray(value) || value.length === 0) {
      continue;
    }
    const existing = next[key];
    if (!Array.isArray(existing) || existing.length === 0) {
      next[key] = value;
    }
  }
  return next;
}

function mergeSharedOntoItems(
  items: NormalizedProductDetailsItem[],
  shared: Record<string, unknown>
): NormalizedProductDetailsItem[] {
  const sharedPlants = normalizePlants(shared);
  const sharedPayments = Array.isArray(shared.payments) ? shared.payments : undefined;
  const sharedCategory = toRecord(shared.category);
  const sharedManufacturer = normalizeManufacturerFromSource(shared);
  const sharedVendor = normalizeUrnVendorFields(shared);

  return items.map((item) => {
    const withSharedDocs = mergeSharedDocumentArrays(
      item as Record<string, unknown>,
      shared,
    );
    const itemPlants = Array.isArray(item.plants) && item.plants.length > 0 ? item.plants : sharedPlants;
    const itemPayments =
      Array.isArray(item.payments) && item.payments.length > 0 ? item.payments : sharedPayments;
    const vendor = normalizeUrnVendorFields({
      ...shared,
      ...(item as Record<string, unknown>),
      vendor: item.vendor ?? shared.vendor,
      vendor_details: (item as Record<string, unknown>).vendor_details ?? shared.vendor_details,
    });

    return {
      ...withSharedDocs,
      category: item.category ?? sharedCategory,
      manufacturer:
        item.manufacturer ??
        normalizeManufacturerFromSource({
          ...shared,
          ...(item as Record<string, unknown>),
        }) ??
        sharedManufacturer,
      vendor: {
        ...sharedVendor,
        ...vendor,
        companyName: vendor.companyName || sharedVendor.companyName,
        vendorName: vendor.vendorName || sharedVendor.vendorName,
        contactPersonName: vendor.contactPersonName || sharedVendor.contactPersonName,
        email: vendor.email || sharedVendor.email,
        phone: vendor.phone || sharedVendor.phone,
        stateName: vendor.stateName || sharedVendor.stateName,
        cityName: vendor.cityName || sharedVendor.cityName,
      },
      plants: itemPlants,
      payments: itemPayments,
    };
  });
}

function normalizeDetailRow(raw: unknown, shared: Record<string, unknown>): NormalizedProductDetailsItem | null {
  const rec = toRecord(raw);
  if (!rec) return null;

  const merged = { ...shared, ...rec };
  const productDetails =
    toRecord(merged.product_details) ??
    (pickString(merged.eoiNo, merged.eoi_no)
      ? {
          productId: parseDetailProductId(merged.productId ?? merged.product_id),
          eoiNo: pickString(merged.eoiNo, merged.eoi_no),
          productName: pickString(merged.productName, merged.product_name),
          plantCount:
            typeof merged.plantCount === "number"
              ? merged.plantCount
              : typeof merged.plant_count === "number"
                ? merged.plant_count
                : undefined,
          productStatus: parseDetailProductStatus(merged.productStatus ?? merged.product_status),
          urnStatus:
            typeof merged.urnStatus === "number"
              ? merged.urnStatus
              : typeof merged.urn_status === "number"
                ? merged.urn_status
                : undefined,
        }
      : null);

  const manufacturer = normalizeManufacturerFromSource(merged);
  const manufacturerId = manufacturer?._id ?? "";

  const vendor = normalizeUrnVendorFields(merged);
  const vendorWithId =
    vendor._id || manufacturerId
      ? { ...vendor, _id: vendor._id || manufacturerId }
      : vendor;

  return {
    ...merged,
    product_details: productDetails,
    manufacturer,
    vendor: vendorWithId,
    plants: normalizePlants(merged),
    payments: Array.isArray(merged.payments) ? merged.payments : undefined,
  };
}

/** Map GET /api/admin/products/details/{urn} (and vendor equivalent) into UI rows. */
export function normalizeProductDetailsPayload(data: unknown): NormalizedProductDetailsItem[] {
  if (Array.isArray(data)) {
    const shared: Record<string, unknown> = {};
    const items = data
      .map((row) => normalizeDetailRow(row, shared))
      .filter((row): row is NormalizedProductDetailsItem => row !== null);
    return mergeSharedOntoItems(items, shared);
  }

  const root = toRecord(data);
  if (!root) return [];

  const shared = extractSharedUrnContext(root);
  const rawRows = extractRawDetailRows(root);
  if (rawRows.length === 0) return [];

  const items = rawRows
    .map((row) => normalizeDetailRow(row, shared))
    .filter((row): row is NormalizedProductDetailsItem => row !== null);

  return mergeSharedOntoItems(items, shared);
}

/**
 * Phone / email / address for the admin EOI drawer: list API often omits these; use normalized URN details.
 */
function pickRawPlantForEoi(raw: Record<string, unknown>, eoiKey: string): Record<string, unknown> | null {
  const rawPlants = raw.plants ?? raw.plantDetails ?? raw.plant_details;
  if (!Array.isArray(rawPlants)) return null;
  const plants = rawPlants
    .map((entry) => toRecord(entry))
    .filter((entry): entry is Record<string, unknown> => entry !== null);
  if (plants.length === 0) return null;
  if (eoiKey) {
    const match = plants.find((plant) => pickString(plant.eoiNo, plant.eoi_no).toLowerCase() === eoiKey);
    if (match) return match;
  }
  return plants[0] ?? null;
}

function pickPhoneEmailFromSources(...sources: Array<Record<string, unknown> | null | undefined>): {
  phone: string;
  email: string;
} {
  let phone = "";
  let email = "";
  for (const source of sources) {
    if (!source) continue;
    if (!phone) {
      phone = pickString(
        source.phone,
        source.mobile,
        source.vendorPhone,
        source.vendor_phone,
        source.contactNumber,
        source.contactPhone,
        source.phoneNumber,
        source.phone_number,
      );
    }
    if (!email) {
      email = pickString(
        source.email,
        source.vendorEmail,
        source.vendor_email,
        source.contactEmail,
        source.contact_email,
        source.email_id,
      );
    }
    if (phone && email) break;
  }
  return { phone, email };
}

export function extractEoiContactForDrawer(
  apiPayload: unknown,
  eoiNo: string
): { phone: string; email: string; location: string; state: string; city: string } {
  const empty = { phone: "", email: "", location: "", state: "", city: "" };
  const key = eoiNo.trim().toLowerCase();
  if (!key || key === "-") return empty;

  const items = normalizeProductDetailsPayload(apiPayload);
  const item =
    items.find((it) => String(it.product_details?.eoiNo ?? "").trim().toLowerCase() === key) ?? items[0];

  if (!item) return empty;

  const vendor = item.vendor;
  const raw = item as Record<string, unknown>;
  const rawVendor = toRecord(raw.vendor);
  const rawVendorDetails = toRecord(raw.vendor_details) ?? toRecord(raw.vendorDetails);
  const rawManufacturer = toRecord(raw.manufacturer);
  const rawPlant = pickRawPlantForEoi(raw, key);
  const payloadRoot = toRecord(apiPayload);
  const shared = payloadRoot ? extractSharedUrnContext(payloadRoot) : {};
  const vendorFromRaw = normalizeUrnVendorFields(raw);

  const paymentSources = (item.payments ?? [])
    .map((payment) => toRecord(payment))
    .filter((payment): payment is Record<string, unknown> => Boolean(payment));

  const { phone, email } = pickPhoneEmailFromSources(
    { phone: vendor?.phone, email: vendor?.email },
    vendorFromRaw,
    rawVendor,
    rawVendorDetails,
    rawManufacturer,
    rawPlant,
    shared,
    raw,
    ...paymentSources,
  );

  const plants = item.plants ?? [];
  const plant =
    plants.find((p) => String(p.eoiNo ?? "").trim().toLowerCase() === key) ?? plants[0];

  const location = pickString(plant?.plantLocation, plant?.plantName);
  let state = pickString(plant?.state);
  if (!state) state = pickString(vendor?.stateName);

  let city = pickString(plant?.city);
  if (!city) city = pickString(vendor?.cityName);

  return { phone, email, location, state, city };
}

export type EoiDrawerDetails = {
  contact: { phone: string; email: string; location: string; state: string; city: string };
  manufacturerName: string;
  productName: string;
  productDetails: string;
  category: string;
  sector: string;
  clientName: string;
  date: string;
};

function findNormalizedDetailItem(apiPayload: unknown, eoiNo: string): NormalizedProductDetailsItem | null {
  const key = eoiNo.trim().toLowerCase();
  const items = normalizeProductDetailsPayload(apiPayload);
  if (items.length === 0) return null;
  if (!key || key === "-") return items[0] ?? null;
  return (
    items.find((it) => String(it.product_details?.eoiNo ?? "").trim().toLowerCase() === key) ??
    items[0] ??
    null
  );
}

/** Full EOI drawer fields from normalized URN details (contact, category, sector, etc.). */
export function extractEoiDrawerDetails(apiPayload: unknown, eoiNo: string): EoiDrawerDetails {
  const emptyContact = { phone: "", email: "", location: "", state: "", city: "" };
  const empty: EoiDrawerDetails = {
    contact: emptyContact,
    manufacturerName: "",
    productName: "",
    productDetails: "",
    category: "",
    sector: "",
    clientName: "",
    date: "",
  };

  const item = findNormalizedDetailItem(apiPayload, eoiNo);
  if (!item) return empty;

  const contact = extractEoiContactForDrawer(apiPayload, eoiNo);
  const manufacturerName = extractEoiManufacturerNameForDrawer(apiPayload, eoiNo);
  const pd = toRecord(item.product_details);
  const categoryRec = toRecord(item.category);
  const sectorRec = toRecord(item.sector) ?? toRecord(pd?.sector);
  const vendor = item.vendor;
  const raw = item as Record<string, unknown>;

  const createdAtRaw = pickString(
    pd?.createdDate,
    pd?.created_date,
    pd?.createdAt,
    raw.createdDate,
    raw.created_date,
    raw.createdAt,
  );

  let date = "";
  if (createdAtRaw) {
    const d = new Date(createdAtRaw);
    if (!Number.isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      date = `${dd}-${mm}-${yyyy}`;
    } else {
      date = createdAtRaw;
    }
  }

  return {
    contact,
    manufacturerName,
    productName: pickString(pd?.productName, pd?.product_name, raw.productName, raw.product_name),
    productDetails: pickString(
      pd?.productDetails,
      pd?.product_details,
      pd?.description,
      raw.productDetails,
      raw.product_details,
      raw.description,
    ),
    category: pickString(
      categoryRec?.categoryName,
      categoryRec?.category_name,
      raw.categoryName,
      raw.category_name,
    ),
    sector: pickString(
      sectorRec?.sectorName,
      sectorRec?.sector_name,
      sectorRec?.sectorTitle,
      sectorRec?.name,
      pd?.sectorName,
      pd?.sector_name,
      raw.sectorName,
      raw.sector_name,
      raw.sector,
    ),
    clientName: pickString(vendor?.vendorName, vendor?.contactPersonName, raw.clientName, raw.client_name),
    date,
  };
}

/** Manufacturer / company name for the admin EOI drawer from normalized URN details. */
export function extractEoiManufacturerNameForDrawer(apiPayload: unknown, eoiNo: string): string {
  const key = eoiNo.trim().toLowerCase();
  if (!key || key === "-") return "";

  const items = normalizeProductDetailsPayload(apiPayload);
  const item =
    items.find((it) => String(it.product_details?.eoiNo ?? "").trim().toLowerCase() === key) ?? items[0];

  if (!item) return "";

  const m = toRecord(item.manufacturer);
  const pd = toRecord(item.product_details);
  const mfrFromPd = toRecord(pd?.manufacturer);
  const raw = item as Record<string, unknown>;
  return pickString(
    m?.manufacturerName,
    m?.manufacturer_name,
    m?.name,
    m?.companyName,
    m?.company_name,
    mfrFromPd?.manufacturerName,
    mfrFromPd?.manufacturer_name,
    mfrFromPd?.name,
    mfrFromPd?.companyName,
    mfrFromPd?.company_name,
    pd?.manufacturerName,
    pd?.manufacturer_name,
    pd?.manufacturer,
    raw.manufacturerName,
    raw.manufacturer_name
  );
}
