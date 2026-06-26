import type { PaymentRow, PaymentStatus } from "@/components/payment/PaymentHistoryTable";

// Re-export shared table types so pages can import them from this API module.
export type { PaymentRow, PaymentStatus };
import { api } from "@/lib/api";
import { formatPaymentCreatedOn } from "@/lib/formatDateDdMmYyyy";

const VALID_STATUS: PaymentStatus[] = ["generated", "approved", "rejected", "pending"];

export type PaymentForType = "certification" | "registration" | "renew";

export type PaymentsPagination = {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
};

export type AdminPaymentsListParams = {
  page?: number;
  limit?: number;
  search?: string;
  paymentType?: PaymentForType;
  sort?: string;
  manufacturerId?: string;
  /** Only set when filtering to one status — omit to load all statuses */
  status?: 0 | 1 | 2 | 3;
};

export type AdminPaymentsListResult = {
  rows: PaymentRow[];
  pagination: PaymentsPagination;
};

/** Admin Payment History filter dropdown — user-facing labels (not raw API codes). */
export type PaymentHistoryFilterStatus = "pending" | "over_due" | "paid";

export const ADMIN_PAYMENT_HISTORY_STATUS_FILTER_OPTIONS: {
  value: PaymentHistoryFilterStatus;
  label: string;
}[] = [
  { value: "pending", label: "Pending" },
  { value: "over_due", label: "Over Due" },
  { value: "paid", label: "Paid" },
];

const PAYMENT_HISTORY_FILTER_STATUSES: PaymentHistoryFilterStatus[] = [
  "pending",
  "over_due",
  "paid",
];

export function isPaymentHistoryFilterStatus(
  value: string
): value is PaymentHistoryFilterStatus {
  return PAYMENT_HISTORY_FILTER_STATUSES.includes(value as PaymentHistoryFilterStatus);
}

/** Map filter selection to backend paymentStatus (0=created, 1=pending review, 2=paid). */
export function paymentHistoryFilterToApi(
  status: PaymentHistoryFilterStatus
): 0 | 1 | 2 {
  switch (status) {
    case "paid":
      return 2;
    case "pending":
      return 1;
    case "over_due":
      return 0;
  }
}

export function paymentStatusToApi(status: PaymentStatus): 0 | 1 | 2 | 3 {
  switch (status) {
    case "generated":
      return 0;
    case "pending":
      return 1;
    case "approved":
      return 2;
    case "rejected":
      return 3;
    default:
      return 1;
  }
}

export function buildAdminPaymentsSort(
  sortKey: string | null,
  sortDir: "asc" | "desc"
): string {
  if (sortKey === "createdOn") {
    return sortDir === "asc" ? "createdAt:asc" : "createdAt:desc";
  }
  if (sortKey === "amount") {
    return sortDir === "asc" ? "quoteTotal:asc" : "quoteTotal:desc";
  }
  return sortDir === "asc" ? "createdAt:asc" : "createdAt:desc";
}

function normalizeStatus(raw: unknown): PaymentStatus {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    if (raw === 0) return "generated";
    if (raw === 1) return "pending";
    if (raw === 2) return "approved";
    if (raw === 3) return "rejected";
  }
  const s = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (s === "0") return "generated";
  if (s === "1") return "pending";
  if (s === "2") return "approved";
  if (s === "3") return "rejected";
  if (VALID_STATUS.includes(s as PaymentStatus)) return s as PaymentStatus;
  if (s === "success" || s === "completed" || s === "paid") return "approved";
  if (s === "failed" || s === "cancelled" || s === "canceled") return "rejected";
  if (s === "draft" || s === "created") return "generated";
  return "pending";
}

function normalizeForType(raw: unknown): PaymentForType {
  const s = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (s === "renew" || s.includes("renewal")) return "renew";
  if (s.includes("regist")) return "registration";
  if (s.includes("cert")) return "certification";
  return "registration";
}

function num(raw: unknown, fallback = 0): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  const n = parseFloat(String(raw ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : fallback;
}

function str(raw: unknown): string {
  return String(raw ?? "").trim();
}

function hasNumeric(raw: unknown): boolean {
  if (typeof raw === "number") return Number.isFinite(raw);
  if (typeof raw === "string") {
    const cleaned = raw.replace(/,/g, "").trim();
    if (!cleaned) return false;
    const n = Number(cleaned);
    return Number.isFinite(n);
  }
  return false;
}

function formatCreatedOn(raw: unknown): string {
  return formatPaymentCreatedOn(raw);
}

function paginationFromRecord(
  p: Record<string, unknown>,
  fallbackPage: number,
  fallbackLimit: number
): PaymentsPagination {
  const limit = num(p.limit ?? p.per_page ?? p.pageSize, fallbackLimit) || fallbackLimit;
  const totalCount = num(
    p.totalCount ?? p.total_count ?? p.total ?? p.count ?? p.totalRecords ?? p.total_records
  );
  const page = num(p.page ?? p.currentPage ?? p.current_page, fallbackPage) || fallbackPage;
  const totalPagesRaw = num(p.totalPages ?? p.total_pages ?? p.pages);
  const totalPages =
    totalPagesRaw > 0
      ? totalPagesRaw
      : totalCount > 0
        ? Math.max(1, Math.ceil(totalCount / limit))
        : 1;
  return {
    page,
    limit,
    totalCount,
    totalPages: Math.max(1, totalPages),
  };
}

function parsePagination(
  raw: unknown,
  fallbackPage: number,
  fallbackLimit: number
): PaymentsPagination {
  const p =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : null;
  if (!p) {
    return { page: fallbackPage, limit: fallbackLimit, totalCount: 0, totalPages: 1 };
  }
  return paginationFromRecord(p, fallbackPage, fallbackLimit);
}

function paginationFromListRoot(
  root: Record<string, unknown>,
  fallbackPage: number,
  fallbackLimit: number
): PaymentsPagination | null {
  const hasTotal =
    root.totalCount != null ||
    root.total_count != null ||
    root.total != null ||
    root.count != null ||
    root.totalPages != null ||
    root.total_pages != null ||
    root.pages != null;
  if (!hasTotal) return null;
  return paginationFromRecord(root, fallbackPage, fallbackLimit);
}

function mapPaymentRow(raw: unknown, index: number): PaymentRow {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const idRaw = r.id ?? r._id ?? r.paymentId ?? r.payment_id;
  const id =
    idRaw != null && String(idRaw).trim() !== "" ? String(idRaw) : `payment-${index}`;

  const urnNumber = str(
    r.urnNumber ?? r.urn_number ?? r.urn ?? r.urnNo ?? r.productUrn ?? r.product_urn
  );

  const vendor = str(
    r.manufacturerName ??
      r.manufacturer_name ??
      r.vendorName ??
      r.vendor_name ??
      r.vendor ??
      r.companyName ??
      r.company_name ??
      r.name
  );

  const forType = normalizeForType(
    r.paymentType ?? r.payment_type ?? r.forType ?? r.for_type ?? r.paymentFor ?? r.payment_for
  );

  const mode = str(r.mode ?? r.paymentMode ?? r.payment_mode ?? r.method ?? "—") || "—";

  const paymentReferenceNo = str(
    r.paymentReferenceNo ??
      r.payment_reference_no ??
      r.paymentReferenceNumber ??
      r.referenceNo ??
      r.reference_no ??
      r.transactionId ??
      r.transaction_id
  );

  const quoteTotal = num(
    r.quoteTotal ?? r.quote_total ?? r.quoteTotalAmount ?? r.quote_total_amount,
    NaN
  );
  const amount = Number.isFinite(quoteTotal)
    ? quoteTotal
    : num(r.amount ?? r.paidAmount ?? r.paid_amount ?? r.totalAmount, 0);

  const status = normalizeStatus(r.paymentStatus ?? r.payment_status ?? r.status);

  const quoteAmount = num(r.quoteAmount ?? r.quote_amount, amount);
  const quoteGstAmount = num(r.quoteGstAmount ?? r.quote_gst_amount ?? r.gstAmount, 0);
  const quoteTdsAmount = num(r.quoteTdsAmount ?? r.quote_tds_amount ?? r.tdsAmount, 0);
  const hasQuoteComponents =
    hasNumeric(r.quoteAmount ?? r.quote_amount) ||
    hasNumeric(r.quoteGstAmount ?? r.quote_gst_amount ?? r.gstAmount) ||
    hasNumeric(r.quoteTdsAmount ?? r.quote_tds_amount ?? r.tdsAmount);
  const paymentTotal = hasQuoteComponents
    ? quoteAmount + quoteGstAmount - quoteTdsAmount
    : num(r.paymentTotal ?? r.payment_total ?? r.grandTotal ?? r.netAmount, amount);

  const createdOn = formatCreatedOn(
    r.createdDate ?? r.created_date ?? r.createdAt ?? r.created_at ?? r.paymentDate
  );

  return {
    id,
    urnNumber: urnNumber || "—",
    vendor: vendor || "—",
    forType,
    mode,
    paymentReferenceNo: paymentReferenceNo || "—",
    amount,
    status,
    quoteAmount,
    quoteGstAmount,
    quoteTdsAmount,
    paymentTotal: Number.isFinite(paymentTotal) ? paymentTotal : amount,
    createdOn,
    manufacturerId: str(r.manufacturerId ?? r.manufacturer_id ?? r.vendorId ?? r.vendor_id) || undefined,
    vendorEmail: str(r.vendorEmail ?? r.vendor_email) || undefined,
  };
}

/** Parse admin GET `/admin/payments/list` response. */
export function parseAdminPaymentsListResponse(
  data: unknown,
  fallbackPage: number,
  fallbackLimit: number
): AdminPaymentsListResult {
  let rowsRaw: unknown[] = [];
  let paginationRaw: unknown = null;

  if (Array.isArray(data)) {
    rowsRaw = data;
  } else if (data && typeof data === "object") {
    const o = data as Record<string, unknown>;
    if (Array.isArray(o.data)) {
      rowsRaw = o.data;
      paginationRaw = o.pagination;
    } else {
      const nested = o.data;
      if (nested && typeof nested === "object" && !Array.isArray(nested)) {
        const d = nested as Record<string, unknown>;
        if (Array.isArray(d.data)) rowsRaw = d.data;
        paginationRaw = d.pagination ?? o.pagination;
      }
    }
    if (!paginationRaw) paginationRaw = o.pagination;
    if (!paginationRaw) {
      const fromRoot = paginationFromListRoot(o, fallbackPage, fallbackLimit);
      if (fromRoot) paginationRaw = fromRoot;
    }
    if (!rowsRaw.length && Array.isArray(o.payments)) rowsRaw = o.payments;
  }

  const rows = rowsRaw.map(mapPaymentRow);
  let pagination = parsePagination(paginationRaw, fallbackPage, fallbackLimit);
  if (rows.length > 0 && pagination.totalCount === 0) {
    const limit = pagination.limit || fallbackLimit;
    if (rows.length < limit) {
      pagination = { ...pagination, totalCount: rows.length, totalPages: 1 };
    }
  }

  return { rows, pagination };
}

const MAX_ADMIN_PAYMENT_LIST_PAGES = 100;

/** Backend GET `/admin/payments/list` caps `limit` at 200. */
export const ADMIN_PAYMENTS_EXPORT_PAGE_SIZE = 200;
export const ADMIN_PAYMENTS_EXPORT_MAX_PAGES = MAX_ADMIN_PAYMENT_LIST_PAGES;

async function discoverAdminPaymentsListTotal(
  params: AdminPaymentsListParams,
  requestedPage: number,
  limit: number,
  firstPage?: AdminPaymentsListResult
): Promise<PaymentsPagination> {
  let totalCount = 0;
  let page = 1;

  if (firstPage && requestedPage === 1) {
    totalCount = firstPage.rows.length;
    if (firstPage.rows.length < limit) {
      return {
        page: requestedPage,
        limit,
        totalCount,
        totalPages: 1,
      };
    }
    page = 2;
  }

  while (page <= MAX_ADMIN_PAYMENT_LIST_PAGES) {
    const { data } = await api.get<unknown>("/admin/payments/list", {
      params: buildAdminPaymentsListQuery({ ...params, page, limit }),
    });
    const next = parseAdminPaymentsListResponse(data, page, limit);
    if (next.pagination.totalCount > 0) {
      return {
        page: requestedPage,
        limit,
        totalCount: next.pagination.totalCount,
        totalPages: Math.max(1, next.pagination.totalPages),
      };
    }
    totalCount += next.rows.length;
    if (next.rows.length < limit) {
      return {
        page: requestedPage,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      };
    }
    page += 1;
  }

  return {
    page: requestedPage,
    limit,
    totalCount,
    totalPages: Math.max(1, Math.ceil(totalCount / limit)),
  };
}

export function buildAdminPaymentsListQuery(
  params: AdminPaymentsListParams
): Record<string, string | number> {
  const query: Record<string, string | number> = {
    page: params.page ?? 1,
    limit: params.limit ?? 10,
    sort: params.sort ?? "createdAt:desc",
  };
  const search = params.search?.trim();
  if (search) query.search = search;
  if (params.paymentType) query.paymentType = params.paymentType;
  if (params.manufacturerId?.trim()) query.manufacturerId = params.manufacturerId.trim();
  if (params.status !== undefined && params.status !== null) {
    query.status = params.status;
  }
  return query;
}

/** Fetches every page for admin payment export (respects backend max page size). */
export async function fetchAllAdminPaymentsForExport(
  params: Omit<AdminPaymentsListParams, "page" | "limit">
): Promise<PaymentRow[]> {
  const out: PaymentRow[] = [];
  let totalPages = 1;

  for (
    let page = 1;
    page <= totalPages && page <= ADMIN_PAYMENTS_EXPORT_MAX_PAGES;
    page += 1
  ) {
    const result = await fetchAdminPaymentsList({
      ...params,
      page,
      limit: ADMIN_PAYMENTS_EXPORT_PAGE_SIZE,
    });
    out.push(...result.rows);
    totalPages = Math.max(1, result.pagination.totalPages);
    if (result.rows.length === 0) break;
  }

  return out;
}

/** Admin platform payment history — all vendors. */
export async function fetchAdminPaymentsList(
  params: AdminPaymentsListParams = {}
): Promise<AdminPaymentsListResult> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;
  const { data } = await api.get<unknown>("/admin/payments/list", {
    params: buildAdminPaymentsListQuery(params),
  });
  const parsed = parseAdminPaymentsListResponse(data, page, limit);
  if (parsed.pagination.totalCount === 0 && parsed.rows.length >= limit) {
    const pagination = await discoverAdminPaymentsListTotal(params, page, limit, parsed);
    return { rows: parsed.rows, pagination };
  }
  return parsed;
}

/**
 * @deprecated Vendor-scoped list — do not use on admin Payment History.
 * Kept for backwards compatibility if referenced elsewhere.
 */
export function parsePaymentsListResponse(data: unknown): PaymentRow[] {
  return parseAdminPaymentsListResponse(data, 1, 50).rows;
}

/** @deprecated Use fetchAdminPaymentsList */
export const PAYMENTS_PATH = "/admin/payments/list";

export function paymentForTypeLabel(type: PaymentForType | string): string {
  if (type === "registration") return "Registration";
  if (type === "certification") return "Certification";
  if (type === "renew") return "Renewal";
  return String(type);
}
