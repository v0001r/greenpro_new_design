import type { AdminRenewUrnDetailsResult } from "@/lib/renew/renewUrnDetails.service";

export type RenewDetailsShape = {
  items: Array<Record<string, unknown>>;
  rawRoot?: Record<string, unknown> | null;
};

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function toAdminRenewDetailsShape(
  details: AdminRenewUrnDetailsResult | null | undefined
): RenewDetailsShape | null {
  if (!details) return null;
  return {
    items: details.items as Array<Record<string, unknown>>,
    rawRoot: details.rawRoot,
  };
}

export function getRenewDetailsPrimaryRow(
  details: RenewDetailsShape | null | undefined
): Record<string, unknown> | null {
  if (!details?.items?.length) return null;
  return details.items[0] ?? null;
}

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

const RENEW_SECTION_FORM_ALIASES: Record<string, string[]> = {
  process_manufacturing: ["process_manufacturing", "manufacturing", "manufacturing_process"],
  process_waste: ["process_waste_management", "process_waste", "waste_management", "waste"],
  process_waste_management: ["process_waste_management", "process_waste", "waste_management", "waste"],
  process_innovation: ["process_innovation", "innovation"],
  innovation: ["process_innovation", "innovation"],
  product_performance: ["product_performance", "performance"],
};

function defaultSectionFormAliases(needle: string): string[] {
  const key = needle.toLowerCase();
  return RENEW_SECTION_FORM_ALIASES[key] ?? [key];
}

function documentMatchesRenewSection(
  doc: Record<string, unknown>,
  needles: string[]
): boolean {
  const form = String(doc.documentForm ?? doc.document_form ?? doc.section ?? doc.documentType ?? doc.document_type ?? "")
    .toLowerCase();
  const sub = String(doc.documentFormSubsection ?? doc.document_form_subsection ?? doc.parameter ?? "")
    .toLowerCase();
  const haystack = `${form} ${sub}`.trim();
  if (!haystack) return false;
  return needles.some((needle) => form.includes(needle) || haystack.includes(needle));
}

function collectRenewDetailSources(
  details: RenewDetailsShape | null | undefined,
  quickView: Record<string, unknown> | null | undefined
): Array<Record<string, unknown>> {
  const sources: Array<Record<string, unknown>> = [];
  const primary = getRenewDetailsPrimaryRow(details);
  if (primary) sources.push(primary);
  if (details?.rawRoot) sources.push(details.rawRoot);
  for (const item of details?.items ?? []) {
    if (item && typeof item === "object") sources.push(item);
  }
  if (quickView) sources.push(quickView);
  return sources;
}

function readDocArray(source: Record<string, unknown>, key: string): Array<Record<string, unknown>> {
  const value = source[key];
  if (!Array.isArray(value)) return [];
  return value.filter((doc) => doc && typeof doc === "object") as Array<Record<string, unknown>>;
}

export function readRenewSectionDocuments(
  details: RenewDetailsShape | null | undefined,
  quickView: Record<string, unknown> | null | undefined,
  sectionKeys: {
    documentFormIncludes: string;
    documentFormAliases?: string[];
    rowDocKeys: string[];
    rootDocKeys?: string[];
  }
): Array<Record<string, unknown>> {
  const needles = [
    sectionKeys.documentFormIncludes,
    ...(sectionKeys.documentFormAliases ?? defaultSectionFormAliases(sectionKeys.documentFormIncludes)),
  ]
    .map((value) => value.toLowerCase())
    .filter(Boolean);

  const sources = collectRenewDetailSources(details, quickView);
  const seen = new Set<string>();
  const dedupe = (rows: Array<Record<string, unknown>>) => {
    const out: Array<Record<string, unknown>> = [];
    for (const row of rows) {
      const id = String(
        row.productDocumentId ??
          row.product_document_id ??
          row.documentId ??
          row._id ??
          `${row.documentName ?? row.document_name ?? ""}-${row.documentLink ?? row.document_link ?? ""}`
      );
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(row);
    }
    return out;
  };

  // 1) Trust per-section document buckets when present (same keys Quick View merges from).
  for (const key of sectionKeys.rowDocKeys) {
    const bucket: Array<Record<string, unknown>> = [];
    for (const source of sources) {
      bucket.push(...readDocArray(source, key));
    }
    if (bucket.length > 0) return dedupe(bucket);
  }

  for (const key of sectionKeys.rootDocKeys ?? []) {
    const bucket: Array<Record<string, unknown>> = [];
    for (const source of sources) {
      bucket.push(...readDocArray(source, key));
    }
    if (bucket.length > 0) return dedupe(bucket);
  }

  // 2) Filter pooled renew document arrays (all_renew_product_documents, etc.).
  const pooledKeys = ["all_renew_product_documents", "all_urn_product_documents", "documents"];
  for (const key of pooledKeys) {
    const bucket: Array<Record<string, unknown>> = [];
    for (const source of sources) {
      bucket.push(...readDocArray(source, key));
    }
    if (bucket.length === 0) continue;
    const filtered = bucket.filter((doc) => documentMatchesRenewSection(doc, needles));
    if (filtered.length > 0) return dedupe(filtered);
  }

  return [];
}

export function readProcessFieldFromDetails(
  details: RenewDetailsShape | null | undefined,
  blockKey: string,
  fieldKeys: string[]
): string {
  const row = getRenewDetailsPrimaryRow(details);
  if (!row) return "";

  const block = toRecord(row[blockKey]);
  for (const key of fieldKeys) {
    const fromBlock = block?.[key];
    if (typeof fromBlock === "string" && fromBlock.trim()) return fromBlock.trim();
    const fromRow = row[key];
    if (typeof fromRow === "string" && fromRow.trim()) return fromRow.trim();
  }
  return "";
}
