import { requireRenewalCycleId } from '@/lib/renew/renewCycleContext';
import api from '@/utils/api';
import type { ProductPerformanceSubmitDto, ProductPerformanceApiBody } from '@/services/productPerformance.service';
import {
  assertRenewProductPerformancePostSuccess,
  parseRenewProductPerformanceApiPayload,
} from '@/lib/renew/renewProductPerformancePayload';
import { resolveRenewApiUrl } from '@/lib/renew/resolveRenewApiUrl';

export type RenewProductPerformanceSubmitDto = ProductPerformanceSubmitDto & {
  renewalCycleId?: string | null;
};

export async function getRenewProductPerformance(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<Record<string, unknown>> {
  const cycle = requireRenewalCycleId(renewalCycleId, 'loading product performance');
  const url = resolveRenewApiUrl(
    `/renew/process-product-performance/${encodeURIComponent(urnNo)}`
  );
  const response = await api.get<unknown>(url, {
    params: { renewalCycleId: cycle, _t: Date.now() },
  });
  const body =
    response && typeof response === 'object' && 'data' in (response as Record<string, unknown>)
      ? (response as { data?: unknown }).data
      : response;
  return parseRenewProductPerformanceApiPayload(body);
}

export async function submitRenewProductPerformance(
  dto: RenewProductPerformanceSubmitDto
): Promise<ProductPerformanceApiBody> {
  const form = new FormData();
  form.append('urnNo', dto.urnNo);
  if (dto.eoiNo?.trim()) {
    form.append('eoiNo', dto.eoiNo.trim());
  }
  form.append(
    'renewalCycleId',
    requireRenewalCycleId(dto.renewalCycleId, 'saving product performance')
  );
  form.append('productPerformanceStatus', String(dto.productPerformanceStatus ?? 0));
  if (dto.renewalType !== undefined && dto.renewalType !== null) {
    form.append('renewalType', String(dto.renewalType));
  }
  const testReports = dto.testReports ?? [];
  form.append('testReports', JSON.stringify(testReports));
  const keepIds = (dto.existingDocumentIds ?? []).filter((id) => Number.isFinite(id) && id > 0);
  /** Always send retain list (even []) so backend applies replace semantics for documents. */
  const serializedKeepIds = JSON.stringify(keepIds);
  form.append('existingDocumentIds', serializedKeepIds);
  form.append('existing_document_ids', serializedKeepIds);
  (dto.files ?? []).forEach((file) => form.append('files', file, file.name));
  const postUrl = resolveRenewApiUrl('/renew/process-product-performance');
  const response = await api.post<ProductPerformanceApiBody>(postUrl, form);
  assertRenewProductPerformancePostSuccess(response);
  return response;
}
