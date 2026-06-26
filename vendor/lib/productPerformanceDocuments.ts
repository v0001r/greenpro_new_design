/** Product Performance test report documents on a URN. */
export function normalizePerformanceDocumentSubsection(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_');
}

export function isProductPerformanceDocument(
  doc: { documentForm?: string; documentFormSubsection?: string } | null | undefined
): boolean {
  if (!doc) return false;
  const form = String(doc.documentForm ?? '').toLowerCase();
  const subsection = normalizePerformanceDocumentSubsection(doc.documentFormSubsection);
  if (form === 'product_performance') return true;
  if (subsection.includes('product_performance')) return true;
  if (subsection.includes('test_report')) return true;
  return subsection === 'products_test_report';
}

export function getProductPerformanceDocumentsFromUrn(urnData: unknown): Array<{
  documentForm?: string;
  documentFormSubsection?: string;
  productDocumentId?: number;
}> {
  if (!urnData || typeof urnData !== 'object') return [];
  const record = urnData as Record<string, unknown>;
  const maybeDocs =
    record.product_performance_documents ||
    record.product_documents ||
    record.all_product_documents ||
    [];
  if (!Array.isArray(maybeDocs)) return [];
  return maybeDocs.filter((doc) => isProductPerformanceDocument(doc as { documentForm?: string }));
}
