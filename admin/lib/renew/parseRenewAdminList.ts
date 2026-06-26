import {
  parseAdminProductsListResponse,
  type UncertifiedEoi,
  type UncertifiedEoiStatus,
  type UncertifiedManufacturer,
  type UncertifiedUrn,
} from "@/lib/adminProductsList";
import { getRenewUrnStatusLabel, type RenewUrnStatusLabel } from "@/lib/renew/urnStatus";
import { parseEoiCategoryFieldsFromApi, parseProductStatusCode, parseUrnStatusCode } from "@/lib/productCategoryChange";
import { formatValidTillDisplay } from "@/lib/validTillDateInput";

type RenewListRow = Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function readString(row: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return "";
}

/** Resolve manufacturer display name from flat or nested API shapes. */
export function readRenewManufacturerName(row: Record<string, unknown>): string {
  for (const key of [
    "manufacturer",
    "vendor",
    "vendorDetails",
    "vendor_details",
    "product_details",
    "productDetails",
  ] as const) {
    const nested = row[key];
    if (!isRecord(nested)) continue;
    const name = readString(
      nested,
      "manufacturerName",
      "manufacturer_name",
      "companyName",
      "company_name",
      "name",
      "vendorName",
      "vendor_name"
    );
    if (name) return name;
  }

  return readString(
    row,
    "manufacturer_name",
    "manufacturerName",
    "manufacturer",
    "vendor_name",
    "vendorName",
    "companyName",
    "company_name",
    "clientName",
    "client_name"
  );
}

function readRenewManufacturerId(row: Record<string, unknown>, name: string, index: number): string {
  const fromRoot = readString(row, "manufacturer_id", "manufacturerId", "vendor_id", "vendorId");
  if (fromRoot) return fromRoot;

  const nested = row.manufacturer ?? row.vendor;
  if (isRecord(nested)) {
    const fromNested = readString(nested, "_id", "id", "manufacturerId", "manufacturer_id", "vendorId");
    if (fromNested) return fromNested;
  }

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug ? `mfr-${slug}` : `mfr-row-${index}`;
}

function formatDate(value: string): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/** Renew Products list — show the actual renewal workflow stage, not generic Pending/Submitted. */
export function renewAdminListUrnStatusLabel(raw: unknown): RenewUrnStatusLabel {
  return getRenewUrnStatusLabel(raw as number | string | null | undefined);
}

function toRenewEoiStatus(raw: unknown): UncertifiedEoiStatus {
  const n = Number(raw);
  if (n === 3) return "Rejected";
  if (n === 2) return "Certified";
  if (n === 1) return "Submitted";
  return "Pending";
}

function isManufacturerGroupedItem(item: unknown): boolean {
  if (!isRecord(item)) return false;
  const hasMfrField = item.manufacturer_id != null || item.manufacturerId != null;
  const hasMfrName = readRenewManufacturerName(item).length > 0;
  return (hasMfrField || hasMfrName) && Array.isArray(item.urns);
}

function isUrnGroupedItem(item: unknown): boolean {
  if (!isRecord(item)) return false;
  return readString(item, "urnNo", "urn_no", "urn_number", "urnNumber").length > 0;
}

function parseRenewListRows(input: unknown): RenewListRow[] {
  if (!isRecord(input)) return [];
  const data = input.data ?? input.items ?? input.rows ?? input;
  return Array.isArray(data) ? (data as RenewListRow[]) : [];
}

function readRawUrnStatus(row: Record<string, unknown>): unknown {
  return row.urnStatus ?? row.urn_status ?? row.status;
}

function buildUrnStatusLookup(rows: RenewListRow[]): Map<string, unknown> {
  const lookup = new Map<string, unknown>();
  for (const item of rows) {
    if (!isRecord(item)) continue;
    if (isManufacturerGroupedItem(item)) {
      const urns = Array.isArray(item.urns) ? item.urns : [];
      for (const urnRow of urns) {
        if (!isRecord(urnRow)) continue;
        const urn = readString(urnRow, "urnNo", "urn_no", "urn_number", "urnNumber");
        if (urn) lookup.set(urn, readRawUrnStatus(urnRow));
      }
      continue;
    }
    if (isUrnGroupedItem(item)) {
      const urn = readString(item, "urnNo", "urn_no", "urn_number", "urnNumber");
      if (urn) lookup.set(urn, readRawUrnStatus(item));
    }
  }
  return lookup;
}

function mapFlatRenewRows(rows: RenewListRow[]): UncertifiedManufacturer[] {
  const mfrMap = new Map<string, UncertifiedManufacturer>();

  rows.forEach((raw, idx) => {
    const r = raw as Record<string, unknown>;
    const manufacturerName = readRenewManufacturerName(r) || "Unknown Manufacturer";
    const manufacturerId = readRenewManufacturerId(r, manufacturerName, idx);
    const urn = readString(r, "urn_no", "urnNo", "urnNumber", "urn_number");
    if (!urn) return;

    const eoiNo = readString(r, "eoi_no", "eoiNo", "eoiNumber") || "-";
    const productName = readString(r, "product_name", "productName") || "-";
    const categoryObj = isRecord(r.category) ? r.category : {};
    const category =
      readString(r, "categoryName", "category_name") ||
      readString(categoryObj, "categoryName", "category_name", "name") ||
      "-";
    const createdAt = readString(r, "created_date", "createdAt", "createdDate");

    const categoryFields = parseEoiCategoryFieldsFromApi(
      r,
      parseUrnStatusCode(r.urnStatus ?? r.urn_status)
    );

    const eoi: UncertifiedEoi = {
      id: readString(r, "_id", "id", "product_id") || `eoi-${idx}`,
      productMongoId: readString(r, "_id", "product_id"),
      productApiId: readString(r, "_id", "product_id", "productId"),
      categoryMongoId: readString(categoryObj, "_id"),
      sectorId: readString(r, "sectorId", "sector_id"),
      sector: readString(r, "sector"),
      eoiNumber: eoiNo,
      clientName: manufacturerName,
      productName,
      productDetails: readString(r, "productDetails", "description"),
      category,
      date: formatDate(createdAt),
      status: toRenewEoiStatus(r.productStatus ?? r.product_status),
      productStatusCode: parseProductStatusCode(r),
      categoryEditable: categoryFields.categoryEditable,
      categoryChangeBlockReason: categoryFields.categoryChangeBlockReason,
      urnWorkflowStatus: categoryFields.urnWorkflowStatus,
      phone: readString(r, "phone", "vendorPhone", "mobile"),
      email: readString(r, "email", "vendorEmail"),
      location: readString(r, "location", "address"),
      state: readString(r, "state"),
      city: readString(r, "city"),
      validTill: formatValidTillDisplay(
        readString(r, "validtill_date", "validTillDate", "valid_till", "validTill")
      ),
      productImage: readString(r, "productImage", "image"),
    };

    let mfr = mfrMap.get(manufacturerId);
    if (!mfr) {
      mfr = {
        id: manufacturerId,
        name: manufacturerName,
        totalUrns: 0,
        totalEois: 0,
        urns: [],
      };
      mfrMap.set(manufacturerId, mfr);
    }

    let urnRow = mfr.urns.find((u) => u.urn === urn);
    if (!urnRow) {
      const urnStatusRaw = r.urnStatus ?? r.urn_status;
      urnRow = {
        urn,
        createdDate: formatDate(createdAt),
        createdDateIso: createdAt,
        status: renewAdminListUrnStatusLabel(urnStatusRaw),
        urnStatusCode: parseUrnStatusCode(urnStatusRaw),
        totalEoi: 0,
        eois: [],
      };
      mfr.urns.push(urnRow);
    }
    urnRow.eois.push(eoi);
    urnRow.totalEoi = urnRow.eois.length;
  });

  return Array.from(mfrMap.values()).map((mfr) => {
    const totalUrns = mfr.urns.length;
    const totalEois = mfr.urns.reduce((sum, u) => sum + u.eois.length, 0);
    return { ...mfr, totalUrns, totalEois };
  });
}

/**
 * Parse `GET /renew/admin/renew-list` (and vendor renew-list when shape matches).
 * Supports manufacturer-grouped, URN-grouped, and flat product rows.
 */
export function parseRenewAdminListResponse(input: unknown): UncertifiedManufacturer[] {
  const rows = parseRenewListRows(input);
  if (rows.length === 0) return [];

  if (isManufacturerGroupedItem(rows[0]) || isUrnGroupedItem(rows[0])) {
    const urnStatusByUrn = buildUrnStatusLookup(rows);
    const parsed = parseAdminProductsListResponse({
      success: true,
      data: rows as never[],
      total: rows.length,
      page: 1,
      limit: rows.length,
    });
    return parsed.manufacturers.map((mfr) => ({
      ...mfr,
      urns: mfr.urns.map((urn) => {
        const urnStatusRaw = urnStatusByUrn.get(urn.urn) ?? urn.urnStatusCode ?? urn.status;
        return {
          ...urn,
          status: renewAdminListUrnStatusLabel(urnStatusRaw),
          urnStatusCode: parseUrnStatusCode(urnStatusRaw) ?? urn.urnStatusCode,
          eois: urn.eois.map((eoi) => ({
            ...eoi,
            validTill: formatValidTillDisplay(eoi.validTill),
          })),
        };
      }),
    }));
  }

  return mapFlatRenewRows(rows);
}
