import api from "@/utils/api";

export type OverallVariant = "pending" | "certified" | "rejected";

export interface ApplicationRow {
  s_no: number;
  product_id: number;
  urn_no: string | null;
  eoi_no: string;
  product_name: string;
  product_approval: string;
  site_visit: string | null;
  certification: string;
  overall: string;
  overall_variant: OverallVariant;
  product_status: number;
  urn_status: number;
}

export interface ApplicationsAndUrnsResponse {
  urn_no: string | null;
  urn_status: number;
  rows: ApplicationRow[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}

export const overallBadgeClass: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border border-amber-200",
  certified: "bg-green-100 text-green-800 border border-green-200",
  rejected: "bg-red-100 text-red-800 border border-red-200",
};

function block(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function parseOverallVariant(v: unknown): OverallVariant {
  const s = String(v ?? "pending").trim().toLowerCase();
  if (s === "certified") return "certified";
  if (s === "rejected") return "rejected";
  return "pending";
}

function parseRow(raw: unknown, index: number): ApplicationRow | null {
  const r = block(raw);
  const eoi = String(r.eoi_no ?? r.eoiNo ?? "").trim();
  if (!eoi) return null;
  return {
    s_no: Number(r.s_no ?? r.sNo ?? index + 1),
    product_id: Number(r.product_id ?? r.productId ?? 0),
    urn_no: r.urn_no != null || r.urnNo != null ? String(r.urn_no ?? r.urnNo ?? "").trim() || null : null,
    eoi_no: eoi,
    product_name: String(r.product_name ?? r.productName ?? "—"),
    product_approval: String(r.product_approval ?? r.productApproval ?? "—"),
    site_visit:
      r.site_visit == null && r.siteVisit == null
        ? null
        : String(r.site_visit ?? r.siteVisit ?? "").trim() || null,
    certification: String(r.certification ?? "Not certified"),
    overall: String(r.overall ?? "Pending"),
    overall_variant: parseOverallVariant(r.overall_variant ?? r.overallVariant),
    product_status: Number(r.product_status ?? r.productStatus ?? 0),
    urn_status: Number(r.urn_status ?? r.urnStatus ?? 0),
  };
}

export function unwrapApplicationsPayload(raw: unknown): ApplicationsAndUrnsResponse {
  const root = block(raw);
  const inner = block(root.data);
  const payload = Object.keys(inner).length ? inner : root;

  const rowsRaw = payload.rows;
  const rows = Array.isArray(rowsRaw)
    ? rowsRaw
        .map((row, i) => parseRow(row, i))
        .filter((r): r is ApplicationRow => r != null)
    : [];

  const urnNoRaw = payload.urn_no ?? payload.urnNo;
  const urn_no =
    urnNoRaw == null || String(urnNoRaw).trim() === "" ? null : String(urnNoRaw).trim();

  return {
    urn_no,
    urn_status: Number(payload.urn_status ?? payload.urnStatus ?? 0),
    rows,
    totalCount: Number(payload.totalCount ?? payload.total_count ?? 0),
    currentPage: Number(payload.currentPage ?? payload.current_page ?? 1),
    totalPages: Number(payload.totalPages ?? payload.total_pages ?? 1),
    limit: Number(payload.limit ?? 10),
  };
}

export type FetchApplicationsParams = {
  urn?: string;
  page?: number;
  limit?: number;
  search?: string;
};

type ApiBody = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

/** GET /vendor/dashboard/applications-and-urns */
export async function fetchVendorDashboardApplications(
  params: FetchApplicationsParams = {}
): Promise<ApplicationsAndUrnsResponse> {
  const query: Record<string, string | number> = {};
  const urn = params.urn?.trim();
  if (urn) query.urn = urn;
  if (params.page != null) query.page = params.page;
  if (params.limit != null) query.limit = params.limit;
  const search = params.search?.trim();
  if (search) query.search = search;

  const res = (await api.get("/api/vendor/dashboard/applications-and-urns", {
    params: query,
  })) as ApiBody & unknown;

  if (res && typeof res === "object" && res.success === false) {
    throw new Error(res.message || "Failed to load applications");
  }

  const raw = res && typeof res === "object" && "data" in res ? res.data : res;
  return unwrapApplicationsPayload(raw);
}
