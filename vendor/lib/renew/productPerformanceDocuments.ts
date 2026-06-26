import { isProductPerformanceDocument } from '@/lib/productPerformanceDocuments';
import type { RenewQuickViewData } from '@/services/renew/renewQuickView.service';

export function getRenewProductPerformanceDocuments(source: unknown): Array<Record<string, unknown>> {
  if (!source || typeof source !== 'object') return [];
  const record = source as Record<string, unknown>;
  const candidates = [
    record.product_performance_documents,
    record.all_renew_product_documents,
    record.documents,
  ];
  for (const docs of candidates) {
    if (!Array.isArray(docs)) continue;
    const filtered = docs.filter((doc) =>
      isProductPerformanceDocument(doc as { documentForm?: string; documentFormSubsection?: string })
    );
    if (filtered.length > 0) return filtered as Array<Record<string, unknown>>;
  }
  return [];
}

export function getRenewProductPerformanceDocumentsFromQuickView(
  quickView: RenewQuickViewData | null | undefined
): Array<Record<string, unknown>> {
  return getRenewProductPerformanceDocuments(quickView);
}
