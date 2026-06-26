import { api } from "@/lib/api";
import { requireRenewalCycleId } from "@/lib/renew/renewCycleContext";
import { renewAdminQuickViewUrl } from "@/lib/renew/renewAdminApiUrls";
import { resolveRenewApiUrl } from "@/lib/renew/resolveRenewApiUrl";
import { unwrapRenewApiData } from "@/lib/renew/renewApiEnvelope";
import {
  assertRenewProductPerformancePostSuccess,
  parseRenewProductPerformanceApiPayload,
} from "@/lib/renew/renewProductPerformancePayload";

export type RenewQuickViewData = Record<string, unknown> & {
  urnNo?: string;
  urnStatus?: number;
  urn_status?: number;
  productRenewStatus?: number;
  product_renew_status?: number;
  vendorId?: string;
  vendor_id?: string;
  manufacturerId?: string;
  manufacturer_id?: string;
  activeRenewalCycle?: Record<string, unknown>;
  activeRenewCycle?: Record<string, unknown>;
  renewalCycle?: Record<string, unknown>;
  payments?: unknown[];
  payment?: Record<string, unknown>;
  products?: unknown[];
  documents?: unknown[];
  all_renew_product_documents?: unknown[];
  manufacturingUnitsSummary?: unknown[];
  manufacturingUnits?: unknown[];
  plants?: unknown[];
  category?: Record<string, unknown>;
};

export { unwrapRenewApiData } from "@/lib/renew/renewApiEnvelope";

export async function getAdminRenewQuickView(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<RenewQuickViewData> {
  const trimmedCycle = renewalCycleId?.trim();
  const url = renewAdminQuickViewUrl(urnNo, trimmedCycle);
  const { data } = await api.get(url, {
    params: { _t: Date.now() },
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
  });
  return unwrapRenewApiData<RenewQuickViewData>(data);
}

export async function getRenewProductPerformance(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<Record<string, unknown>> {
  const cycle = requireRenewalCycleId(renewalCycleId, "loading product performance");
  const url = resolveRenewApiUrl(
    `/renew/process-product-performance/${encodeURIComponent(urnNo.trim())}`
  );
  const { data } = await api.get(url, {
    params: { renewalCycleId: cycle, _t: Date.now() },
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
  });
  return parseRenewProductPerformanceApiPayload(unwrapRenewApiData(data));
}

export async function submitRenewProductPerformance(payload: {
  urnNo: string;
  eoiNo?: string;
  renewalCycleId?: string | null;
  productPerformanceStatus?: number;
  renewalType?: number;
  testReports: Array<{ productName: string; testReportFileName: string; eoiNo?: string }>;
  files?: File[];
  existingDocumentIds?: number[];
}): Promise<unknown> {
  const form = new FormData();
  form.append("urnNo", payload.urnNo);
  if (payload.eoiNo?.trim()) {
    form.append("eoiNo", payload.eoiNo.trim());
  }
  form.append(
    "renewalCycleId",
    requireRenewalCycleId(payload.renewalCycleId, "saving product performance")
  );
  form.append("productPerformanceStatus", String(payload.productPerformanceStatus ?? 0));
  if (payload.renewalType !== undefined && payload.renewalType !== null) {
    form.append("renewalType", String(payload.renewalType));
  }
  const testReports = payload.testReports ?? [];
  form.append("testReports", JSON.stringify(testReports));
  const keepIds = (payload.existingDocumentIds ?? []).filter((id) => Number.isFinite(id) && id > 0);
  form.append("existingDocumentIds", JSON.stringify(keepIds));
  (payload.files ?? []).forEach((file) => form.append("files", file, file.name));
  const { data } = await api.post(resolveRenewApiUrl("/renew/process-product-performance"), form);
  assertRenewProductPerformancePostSuccess(data);
  return data;
}
