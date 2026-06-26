/**
 * Renewal flow — product discontinue (soft-delete certified products).
 * Discontinued products are removed from the list; remaining EOIs are resequenced on the backend.
 */

export const PRODUCT_STATUS_PENDING = 0;
export const PRODUCT_STATUS_SUBMITTED = 1;
export const PRODUCT_STATUS_CERTIFIED = 2;
export const PRODUCT_STATUS_REJECTED = 3;

export type RenewDiscontinueProductRow = {
  id: string;
  eoiNo: string;
  eoiSequence?: number;
  productName: string;
  productStatus: number;
  createdAt: string;
  createdAtIso: string;
};

export function productDiscontinueBasePath(urnNo: string): string {
  return `/api/admin/renewals/${encodeURIComponent(urnNo.trim())}/product-discontinue`;
}

/** Only active certified (2) products can be soft-deleted from this tab. */
export function isProductDiscontinueDeletable(productStatus: number): boolean {
  return productStatus === PRODUCT_STATUS_CERTIFIED;
}

export function formatDiscontinueStatusLabel(productStatus: number): string {
  if (productStatus === PRODUCT_STATUS_CERTIFIED) return "Active";
  if (productStatus === PRODUCT_STATUS_SUBMITTED) return "Submitted";
  if (productStatus === PRODUCT_STATUS_REJECTED) return "Rejected";
  return "Pending";
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function parseStatus(raw: unknown): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : PRODUCT_STATUS_PENDING;
}

function parseCreatedAt(raw: unknown): { display: string; iso: string } {
  const iso = pickString(raw);
  if (!iso) return { display: "-", iso: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { display: iso, iso };
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return { display: `${dd}-${mm}-${yyyy}`, iso: d.toISOString() };
}

export function mapApiProductToDiscontinueRow(raw: Record<string, unknown>): RenewDiscontinueProductRow | null {
  const id = pickString(raw._id, raw.id, raw.productId, raw.product_id);
  if (!id) return null;

  const eoiSequenceRaw = raw.eoiSequence ?? raw.eoi_sequence;
  const eoiSequence =
    eoiSequenceRaw != null && Number.isFinite(Number(eoiSequenceRaw))
      ? Number(eoiSequenceRaw)
      : undefined;

  const created = parseCreatedAt(raw.createdAt ?? raw.created_at ?? raw.createdDate ?? raw.created_date);
  return {
    id,
    eoiNo: pickString(raw.eoiNo, raw.eoi_no) || "-",
    eoiSequence,
    productName: pickString(raw.productName, raw.product_name) || "-",
    productStatus: parseStatus(raw.productStatus ?? raw.product_status),
    createdAt: created.display,
    createdAtIso: created.iso,
  };
}

function parseEoiSortKey(eoiNo: string): number {
  const digits = String(eoiNo ?? "").replace(/\D/g, "");
  if (!digits) return Number.MAX_SAFE_INTEGER;
  const n = Number(digits);
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
}

function sortDiscontinueRows(rows: RenewDiscontinueProductRow[]): RenewDiscontinueProductRow[] {
  return [...rows].sort((a, b) => {
    const seqA = a.eoiSequence ?? Number.MAX_SAFE_INTEGER;
    const seqB = b.eoiSequence ?? Number.MAX_SAFE_INTEGER;
    if (seqA !== seqB) return seqA - seqB;
    const eoiNumA = parseEoiSortKey(a.eoiNo);
    const eoiNumB = parseEoiSortKey(b.eoiNo);
    if (eoiNumA !== eoiNumB) return eoiNumA - eoiNumB;
    const ta = a.createdAtIso ? Date.parse(a.createdAtIso) : 0;
    const tb = b.createdAtIso ? Date.parse(b.createdAtIso) : 0;
    if (ta !== tb) return ta - tb;
    return a.eoiNo.localeCompare(b.eoiNo);
  });
}

export function parseProductDiscontinueListResponse(data: unknown): RenewDiscontinueProductRow[] {
  const root =
    data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
  const nested = root.data ?? root.products ?? root.items ?? data;
  const rows = Array.isArray(nested) ? nested : [];
  const mapped: RenewDiscontinueProductRow[] = [];
  rows.forEach((row) => {
    if (!row || typeof row !== "object") return;
    const item = mapApiProductToDiscontinueRow(row as Record<string, unknown>);
    if (item) mapped.push(item);
  });
  return sortDiscontinueRows(mapped);
}

export function removeDiscontinuedProductFromRows(
  rows: RenewDiscontinueProductRow[],
  productId: string
): RenewDiscontinueProductRow[] {
  return rows.filter((row) => row.id !== productId);
}
