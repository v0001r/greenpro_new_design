import api from '@/utils/api';

export type PaymentListStatus = 0 | 1 | 2 | 3;
export type PaymentListType = 'registration' | 'certification' | 'renew';

export type PaymentListParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: PaymentListStatus;
  paymentType?: PaymentListType;
  sort?: 'asc' | 'desc';
};

export type PaymentListRow = {
  _id: string;
  paymentId: number;
  urnNo: string;
  quoteAmount: number;
  quoteGstAmount: number;
  quoteTdsAmount: number;
  quoteTotal: number;
  paymentType: PaymentListType | string;
  paymentMode?: string;
  paymentReferenceNo?: string;
  paymentChequeDate?: string;
  productsToBeCertified?: string;
  paymentStatus: PaymentListStatus;
  vendorProposalApprovalStatus?: number;
  vendor_proposal_approval_status?: number;
  proposalRejectionRemarks?: string | null;
  paymentRejectionRemarks?: string | null;
  createdDate: string;
  updatedDate: string;
  proposalFile?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
};

export type PaymentsListPagination = {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
};

export type PaymentsListResult = {
  rows: PaymentListRow[];
  pagination: PaymentsListPagination;
};

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function str(v: unknown): string {
  if (v == null) return '';
  return String(v).trim();
}

function record(v: unknown): Record<string, unknown> | null {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>;
  return null;
}

function paginationFromRecord(
  p: Record<string, unknown>,
  fallbackPage: number,
  fallbackLimit: number
): PaymentsListPagination {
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
  return { page, limit, totalCount, totalPages: Math.max(1, totalPages) };
}

function parsePagination(raw: unknown, page: number, limit: number): PaymentsListPagination {
  const p = record(raw);
  if (!p) {
    return { page, limit, totalCount: 0, totalPages: 1 };
  }
  return paginationFromRecord(p, page, limit);
}

function paginationFromListRoot(
  root: Record<string, unknown>,
  fallbackPage: number,
  fallbackLimit: number
): PaymentsListPagination | null {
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

function parsePaymentRow(raw: unknown): PaymentListRow | null {
  const r = record(raw);
  if (!r) return null;
  const id = str(r._id ?? r.id);
  if (!id) return null;
  return {
    ...r,
    _id: id,
    paymentId: num(r.paymentId),
    urnNo: str(r.urnNo ?? r.urn_no),
    quoteAmount: num(r.quoteAmount ?? r.quote_amount),
    quoteGstAmount: num(r.quoteGstAmount ?? r.quote_gst_amount),
    quoteTdsAmount: num(r.quoteTdsAmount ?? r.quote_tds_amount),
    quoteTotal: num(r.quoteTotal ?? r.quote_total ?? r.quoteAmount ?? r.quote_amount),
    paymentType: str(r.paymentType ?? r.payment_type) || 'registration',
    paymentMode: str(r.paymentMode ?? r.payment_mode) || undefined,
    paymentReferenceNo: str(r.paymentReferenceNo ?? r.payment_reference_no) || undefined,
    paymentChequeDate: str(r.paymentChequeDate ?? r.payment_cheque_date) || undefined,
    productsToBeCertified: str(r.productsToBeCertified ?? r.products_to_be_certified) || undefined,
    paymentStatus: num(r.paymentStatus ?? r.payment_status) as PaymentListStatus,
    vendorProposalApprovalStatus:
      r.vendorProposalApprovalStatus != null
        ? num(r.vendorProposalApprovalStatus)
        : r.vendor_proposal_approval_status != null
          ? num(r.vendor_proposal_approval_status)
          : undefined,
    proposalRejectionRemarks:
      (r.proposalRejectionRemarks ?? r.proposal_rejection_remarks ?? null) as string | null,
    paymentRejectionRemarks:
      (r.paymentRejectionRemarks ?? r.payment_rejection_remarks ?? null) as string | null,
    createdDate: str(r.createdDate ?? r.created_date ?? r.createdAt ?? r.created_at),
    updatedDate: str(r.updatedDate ?? r.updated_date ?? r.updatedAt ?? r.updated_at),
    proposalFile: str(r.proposalFile ?? r.proposal_file) || undefined,
    createdAt: str(r.createdAt ?? r.created_at) || undefined,
    updatedAt: str(r.updatedAt ?? r.updated_at) || undefined,
  };
}

/** Parse GET /payments list body (axios interceptor already unwraps to payload). */
export function parsePaymentsListResponse(
  raw: unknown,
  fallbackPage: number,
  fallbackLimit: number
): PaymentsListResult {
  const root = record(raw);
  let rowsRaw: unknown[] = [];
  let paginationRaw: unknown = null;

  if (root) {
    if (Array.isArray(root.data)) {
      rowsRaw = root.data;
      paginationRaw = root.pagination;
    } else {
      const nested = record(root.data);
      if (nested && Array.isArray(nested.data)) {
        rowsRaw = nested.data;
        paginationRaw = nested.pagination ?? root.pagination;
      } else if (Array.isArray(root.payments)) {
        rowsRaw = root.payments;
        paginationRaw = root.pagination;
      }
    }
    if (!paginationRaw) {
      paginationRaw = paginationFromListRoot(root, fallbackPage, fallbackLimit);
    }
  } else if (Array.isArray(raw)) {
    rowsRaw = raw;
  }

  const rows = rowsRaw
    .map(parsePaymentRow)
    .filter((r): r is PaymentListRow => r !== null);

  let pagination = parsePagination(paginationRaw, fallbackPage, fallbackLimit);
  if (rows.length > 0 && pagination.totalCount === 0) {
    const limit = pagination.limit || fallbackLimit;
    if (rows.length < limit) {
      pagination = {
        ...pagination,
        totalCount: rows.length,
        totalPages: 1,
      };
    }
  }

  return { rows, pagination };
}

const MAX_PAYMENT_LIST_PAGES = 100;
const PAYMENTS_EXPORT_PAGE_SIZE = 100;
const PAYMENTS_EXPORT_MAX_PAGES = 100;

/** When the API omits totalCount, scan from page 1 until a short page to compute totals. */
async function discoverPaymentsListTotal(
  params: PaymentListParams,
  requestedPage: number,
  limit: number,
  firstPage?: PaymentsListResult
): Promise<PaymentsListPagination> {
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

  while (page <= MAX_PAYMENT_LIST_PAGES) {
    const res = await api.get<unknown>('/payments', {
      params: buildPaymentsListQuery({ ...params, page, limit }),
    });
    const next = parsePaymentsListResponse(res, page, limit);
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

export function buildPaymentsListQuery(params: PaymentListParams): Record<string, string | number> {
  const query: Record<string, string | number> = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
    sort: params.sort ?? 'desc',
  };
  const search = params.search?.trim();
  if (search) query.search = search;
  if (params.paymentType) query.paymentType = params.paymentType;
  if (params.status !== undefined && params.status !== null) {
    query.status = params.status;
  }
  return query;
}

export async function fetchPayments(params: PaymentListParams = {}): Promise<PaymentsListResult> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const res = await api.get<unknown>('/payments', { params: buildPaymentsListQuery(params) });
  const parsed = parsePaymentsListResponse(res, page, limit);
  if (parsed.pagination.totalCount === 0 && parsed.rows.length >= limit) {
    const pagination = await discoverPaymentsListTotal(params, page, limit, parsed);
    return { rows: parsed.rows, pagination };
  }
  return parsed;
}

/** Fetches every page for vendor payment export (respects current filters). */
export async function fetchAllPaymentsForExport(
  params: Omit<PaymentListParams, "page" | "limit">
): Promise<PaymentListRow[]> {
  const out: PaymentListRow[] = [];
  let totalPages = 1;

  for (
    let page = 1;
    page <= totalPages && page <= PAYMENTS_EXPORT_MAX_PAGES;
    page += 1
  ) {
    const result = await fetchPayments({
      ...params,
      page,
      limit: PAYMENTS_EXPORT_PAGE_SIZE,
    });
    out.push(...result.rows);
    totalPages = Math.max(1, result.pagination.totalPages);
    if (result.rows.length === 0) break;
  }

  return out;
}

export function paymentTypeLabel(type: string | undefined): string {
  const t = (type || '').toLowerCase();
  if (t === 'registration') return 'Registration';
  if (t === 'certification') return 'Certification';
  if (t === 'renew') return 'Renewal';
  return type || '—';
}

export function paymentStatusLabel(status: number): string {
  switch (status) {
    case 2:
      return 'Paid';
    case 1:
      return 'Pending';
    case 0:
      return 'Over Due';
    case 3:
      return 'Rejected';
    default:
      return 'Pending';
  }
}

export function paymentStatusBadgeClass(status: number): string {
  switch (status) {
    case 0:
      return 'bg-gray-100 text-gray-800';
    case 1:
      return 'bg-amber-100 text-amber-900';
    case 2:
      return 'bg-green-100 text-green-800';
    case 3:
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

export function paymentModeLabel(mode?: string | null): string {
  const m = (mode || '').trim();
  if (!m) return '—';
  return m.toLowerCase();
}

export function formatPaymentCreatedOn(value?: string | null): string {
  const v = String(value ?? '').trim();
  if (!v) return '—';
  if (/^\d{2}-\d{2}-\d{4}$/.test(v)) return v;
  const match = v.match(/^\s*(\d{1,2})\s+([A-Za-z]+),\s+(\d{4})\s*$/);
  if (!match) {
    try {
      const date = new Date(v);
      if (!Number.isNaN(date.getTime())) {
        const dd = String(date.getDate()).padStart(2, '0');
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const yyyy = date.getFullYear();
        return `${dd}-${mm}-${yyyy}`;
      }
    } catch {
      return v;
    }
    return v;
  }
  const day = Number(match[1]);
  const monthName = match[2].toLowerCase();
  const year = Number(match[3]);
  const months: Record<string, number> = {
    january: 1,
    february: 2,
    march: 3,
    april: 4,
    may: 5,
    june: 6,
    july: 7,
    august: 8,
    september: 9,
    october: 10,
    november: 11,
    december: 12,
  };
  const mm = months[monthName];
  if (!mm || !Number.isFinite(day) || !Number.isFinite(year)) return v;
  const dd = String(day).padStart(2, '0');
  const m2 = String(mm).padStart(2, '0');
  return `${dd}-${m2}-${year}`;
}

export function mapPaymentStatusToBadge(status: number): {
  label: 'Paid' | 'Pending' | 'Over Due' | 'Rejected';
  variant: 'success' | 'warning' | 'destructive' | 'default';
} {
  switch (status) {
    case 2:
      return { label: 'Paid', variant: 'success' };
    case 0:
      return { label: 'Over Due', variant: 'destructive' };
    case 3:
      return { label: 'Rejected', variant: 'default' };
    case 1:
    default:
      return { label: 'Pending', variant: 'warning' };
  }
}

export function formatPaymentInr(amount?: number | null): string {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
    return '₹0.00';
  }
  return `₹${Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Admin-aligned payment history status filter values. */
export type PaymentHistoryFilterStatus = 'pending' | 'over_due' | 'paid';

export const VENDOR_PAYMENT_HISTORY_STATUS_FILTER_OPTIONS: {
  value: PaymentHistoryFilterStatus;
  label: string;
}[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'over_due', label: 'Over Due' },
  { value: 'paid', label: 'Paid' },
];

const PAYMENT_HISTORY_FILTER_STATUSES: PaymentHistoryFilterStatus[] = [
  'pending',
  'over_due',
  'paid',
];

export function isPaymentHistoryFilterStatus(
  value: string
): value is PaymentHistoryFilterStatus {
  return PAYMENT_HISTORY_FILTER_STATUSES.includes(value as PaymentHistoryFilterStatus);
}

/** Map filter selection to backend paymentStatus (0=over due, 1=pending, 2=paid). */
export function paymentHistoryFilterToApi(
  status: PaymentHistoryFilterStatus
): 0 | 1 | 2 {
  switch (status) {
    case 'paid':
      return 2;
    case 'pending':
      return 1;
    case 'over_due':
      return 0;
  }
}
