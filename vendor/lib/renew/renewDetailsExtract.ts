export type RenewDetailsShape = {
  items: Array<Record<string, unknown>>;
  rawRoot?: Record<string, unknown> | null;
};

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function getRenewDetailsPrimaryRow(
  details: RenewDetailsShape | null | undefined
): Record<string, unknown> | null {
  if (!details?.items?.length) return null;
  return details.items[0] ?? null;
}

/** True when renew details has saved performance rows (not merely an empty testReports key). */
export function hasRenewProductPerformanceInDetails(
  details: RenewDetailsShape | null | undefined
): boolean {
  const payload = buildProductPerformanceHydrationPayload(details);
  if (!payload) return false;
  const nested = payload.testReports;
  const flat = payload.product_performance_test_reports;
  const hasNested = Array.isArray(nested) && nested.length > 0;
  const hasFlat = Array.isArray(flat) && flat.length > 0;
  return hasNested || hasFlat;
}

export function buildProductPerformanceHydrationPayload(
  details: RenewDetailsShape | null | undefined
): Record<string, unknown> | null {
  if (!details?.items?.length) return null;

  const primary = getRenewDetailsPrimaryRow(details)!;
  const perf = toRecord(primary.product_performance ?? primary.productPerformance);
  const root = details.rawRoot ?? null;

  const docs =
    primary.product_performance_documents ??
    primary.all_renew_product_documents ??
    primary.all_urn_product_documents ??
    root?.product_performance_documents ??
    root?.all_renew_product_documents ??
    root?.all_urn_product_documents;

  /** Authoritative: embedded `testReports[]` on primary `product_performance` only (Mongo shape). */
  const nestedFromPerf =
    (Array.isArray(perf?.testReports) && perf!.testReports.length > 0 && perf!.testReports) ||
    (Array.isArray(perf?.test_reports) && perf!.test_reports.length > 0 && perf!.test_reports) ||
    null;

  if (nestedFromPerf) {
    return {
      testReports: nestedFromPerf,
      product_performance: perf ?? { testReports: nestedFromPerf },
      product_performance_documents: docs,
      all_renew_product_documents: docs,
    };
  }

  /** Legacy flat child-table rows on the primary detail row only. */
  const flatOnPrimary =
    (Array.isArray(primary.product_performance_test_reports) &&
      primary.product_performance_test_reports.length > 0 &&
      primary.product_performance_test_reports) ||
    (Array.isArray(primary.productPerformanceTestReports) &&
      primary.productPerformanceTestReports.length > 0 &&
      primary.productPerformanceTestReports) ||
    null;

  if (flatOnPrimary) {
    return {
      testReports: [],
      product_performance: perf ?? undefined,
      product_performance_test_reports: flatOnPrimary,
      product_performance_documents: docs,
      all_renew_product_documents: docs,
    };
  }

  /** Empty `testReports[]` on perf block — saved with no rows; do not use root-level productName stubs. */
  if (perf && (Array.isArray(perf.testReports) || Array.isArray(perf.test_reports))) {
    return {
      testReports: [],
      product_performance: perf,
      product_performance_documents: docs,
      all_renew_product_documents: docs,
    };
  }

  return null;
}

export function readRenewSectionDocuments(
  details: RenewDetailsShape | null | undefined,
  quickView: Record<string, unknown> | null | undefined,
  sectionKeys: {
    documentFormIncludes: string;
    rowDocKeys: string[];
    rootDocKeys?: string[];
  }
): Array<Record<string, unknown>> {
  const row = getRenewDetailsPrimaryRow(details);
  const candidates: unknown[] = [];

  if (row) {
    for (const key of sectionKeys.rowDocKeys) {
      candidates.push(row[key]);
    }
    candidates.push(row.all_renew_product_documents);
    candidates.push(row.all_urn_product_documents);
  }

  if (details?.rawRoot) {
    for (const key of sectionKeys.rootDocKeys ?? []) {
      candidates.push(details.rawRoot[key]);
    }
    candidates.push(details.rawRoot.all_renew_product_documents);
  }

  if (quickView) {
    candidates.push(quickView.all_renew_product_documents);
    candidates.push(quickView.documents);
  }

  const needle = sectionKeys.documentFormIncludes.toLowerCase();
  for (const source of candidates) {
    if (!Array.isArray(source)) continue;
    const filtered = source.filter((doc) => {
      const form = String((doc as Record<string, unknown>).documentForm ?? '').toLowerCase();
      return form.includes(needle);
    }) as Array<Record<string, unknown>>;
    if (filtered.length > 0) return filtered;
  }

  return [];
}

export function readProcessFieldFromDetails(
  details: RenewDetailsShape | null | undefined,
  blockKey: string,
  fieldKeys: string[]
): string {
  const row = getRenewDetailsPrimaryRow(details);
  if (!row) return '';

  const block = toRecord(row[blockKey]);
  for (const key of fieldKeys) {
    const fromBlock = block?.[key];
    if (typeof fromBlock === 'string' && fromBlock.trim()) return fromBlock.trim();
    const fromRow = row[key];
    if (typeof fromRow === 'string' && fromRow.trim()) return fromRow.trim();
  }
  return '';
}
