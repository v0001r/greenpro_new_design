export type RenewProductPerformanceTestReportRow = {
  productName: string;
  testReportFileName: string;
  eoiNo?: string;
};

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function mapTestReportRow(source: unknown): RenewProductPerformanceTestReportRow {
  const rec =
    source && typeof source === "object" && !Array.isArray(source)
      ? (source as Record<string, unknown>)
      : {};
  return {
    productName: pickString(rec.productName, rec.product_name),
    testReportFileName: pickString(
      rec.testReportFileName,
      rec.test_report_file_name,
      rec.testReportFile,
      rec.test_report_file,
      rec.fileName,
      rec.file_name,
      rec.documentLink,
      rec.document_link,
      rec.uploadedFileName,
      rec.uploaded_file_name
    ),
    eoiNo: pickString(rec.eoiNo, rec.eoi_no) || undefined,
  };
}

function filterPopulatedRows(
  rows: RenewProductPerformanceTestReportRow[]
): RenewProductPerformanceTestReportRow[] {
  return rows.filter((row) => row.productName || row.testReportFileName);
}

function dedupeTestReportRows(
  rows: RenewProductPerformanceTestReportRow[]
): RenewProductPerformanceTestReportRow[] {
  const seen = new Set<string>();
  const out: RenewProductPerformanceTestReportRow[] = [];
  for (const row of rows) {
    const key = `${row.eoiNo ?? ""}\0${row.productName}\0${row.testReportFileName}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}

function getPerformanceDocs(payload: Record<string, unknown>): Array<Record<string, unknown>> {
  for (const key of [
    "product_performance_documents",
    "all_renew_product_documents",
    "documents",
  ]) {
    const docs = payload[key];
    if (!Array.isArray(docs)) continue;
    const filtered = docs.filter((doc) => {
      const form = String((doc as Record<string, unknown>).documentForm ?? "").toLowerCase();
      return form.includes("product_performance");
    });
    if (filtered.length > 0) return filtered as Array<Record<string, unknown>>;
  }
  return [];
}

function isRenewPerformanceDocument(rec: Record<string, unknown>): boolean {
  return (
    rec.processRenewProductPerformanceId != null ||
    rec.process_renew_product_performance_id != null ||
    Array.isArray(rec.testReports) ||
    Array.isArray(rec.test_reports)
  );
}

function mergePerformanceDocumentsFromDataArray(items: unknown[]): Record<string, unknown> {
  const allTestReports: unknown[] = [];

  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const nested = rec.testReports ?? rec.test_reports;
    if (Array.isArray(nested)) {
      allTestReports.push(...nested);
      continue;
    }
    if (isRenewPerformanceDocument(rec)) {
      allTestReports.push({
        productName: pickString(rec.productName, rec.product_name),
        testReportFileName: pickString(
          rec.testReportFileName,
          rec.test_report_file_name,
          rec.fileName,
          rec.file_name
        ),
        eoiNo: pickString(rec.eoiNo, rec.eoi_no) || undefined,
      });
    }
  }

  return {
    testReports: allTestReports,
    product_performance: { testReports: allTestReports },
    rows: items.filter((item) => item && typeof item === "object") as Array<Record<string, unknown>>,
  };
}

export function parseRenewProductPerformanceApiPayload(response: unknown): Record<string, unknown> {
  if (!response || typeof response !== "object") return {};
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(pickString(root.message) || "Renew product performance request failed");
  }
  const layer = root.data ?? root.item;

  if (Array.isArray(layer) && layer.length > 0) {
    const first = layer[0];
    if (first && typeof first === "object" && isRenewPerformanceDocument(first as Record<string, unknown>)) {
      return mergePerformanceDocumentsFromDataArray(layer);
    }
  }

  if (layer && typeof layer === "object" && !Array.isArray(layer)) {
    const merged = { ...(layer as Record<string, unknown>) };
    if (!Array.isArray(merged.rows) && Array.isArray(root.rows)) {
      merged.rows = root.rows;
    }
    if (!merged.all_renew_product_documents && root.all_renew_product_documents) {
      merged.all_renew_product_documents = root.all_renew_product_documents;
    }
    if (!merged.product_performance_documents && root.product_performance_documents) {
      merged.product_performance_documents = root.product_performance_documents;
    }
    if (
      isRenewPerformanceDocument(merged) &&
      !Array.isArray(merged.testReports) &&
      !merged.product_performance
    ) {
      return mergePerformanceDocumentsFromDataArray([merged]);
    }
    return merged;
  }
  return root;
}

function extractFromRenewPerformanceProductRows(
  rawRows: unknown[]
): RenewProductPerformanceTestReportRow[] {
  const out: RenewProductPerformanceTestReportRow[] = [];

  for (const item of rawRows) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const rowEoi = pickString(rec.eoiNo, rec.eoi_no);

    const nested = rec.testReports ?? rec.test_reports;
    if (Array.isArray(nested)) {
      if (nested.length > 0) {
        for (const tr of nested) {
          const mapped = mapTestReportRow(tr);
          if (!mapped.eoiNo && rowEoi) mapped.eoiNo = rowEoi;
          if (!mapped.productName) mapped.productName = pickString(rec.productName, rec.product_name);
          if (mapped.productName || mapped.testReportFileName) out.push(mapped);
        }
      }
      continue;
    }

    const mapped = mapTestReportRow(rec);
    if (!mapped.eoiNo && rowEoi) mapped.eoiNo = rowEoi;
    if (mapped.productName || mapped.testReportFileName) out.push(mapped);
  }

  return filterPopulatedRows(out);
}

function extractSavedTestReportsFromProductRowList(
  rawRows: unknown[]
): RenewProductPerformanceTestReportRow[] {
  if (!Array.isArray(rawRows) || rawRows.length === 0) return [];

  const nestedOnly = extractFromRenewPerformanceProductRows(
    rawRows.filter((item) => {
      if (!item || typeof item !== "object") return false;
      const rec = item as Record<string, unknown>;
      const nested = rec.testReports ?? rec.test_reports;
      return Array.isArray(nested) && nested.length > 0;
    })
  );
  if (nestedOnly.length > 0) return nestedOnly;

  return extractFromRenewPerformanceProductRows(
    rawRows.filter((item) => {
      if (!item || typeof item !== "object") return false;
      const rec = item as Record<string, unknown>;
      return Boolean(
        pickString(rec.testReportFileName, rec.test_report_file_name, rec.fileName, rec.file_name)
      );
    })
  );
}

export function extractRenewProductPerformanceTestReports(
  payload: Record<string, unknown>
): RenewProductPerformanceTestReportRow[] {
  let rows: RenewProductPerformanceTestReportRow[] = [];

  if (Array.isArray(payload.testReports)) {
    const fromRoot = filterPopulatedRows(payload.testReports.map(mapTestReportRow));
    if (fromRoot.length > 0) rows = fromRoot;
  }

  if (rows.length === 0) {
    const perf = payload.product_performance ?? payload.productPerformance;
    if (perf && typeof perf === "object" && !Array.isArray(perf)) {
      const perfRec = perf as Record<string, unknown>;
      if (Array.isArray(perfRec.testReports)) {
        rows = filterPopulatedRows(perfRec.testReports.map(mapTestReportRow));
      } else if (Array.isArray(perfRec.test_reports)) {
        rows = filterPopulatedRows(perfRec.test_reports.map(mapTestReportRow));
      }
    }
  }

  if (rows.length === 0) {
    const legacy =
      payload.product_performance_test_reports ?? payload.productPerformanceTestReports;
    if (Array.isArray(legacy) && legacy.length > 0) {
      rows = filterPopulatedRows(legacy.map(mapTestReportRow));
    }
  }

  if (rows.length === 0) {
    const renewRows = payload.rows ?? payload.processRenewProductPerformanceRows;
    if (Array.isArray(renewRows) && renewRows.length > 0) {
      rows = extractSavedTestReportsFromProductRowList(renewRows);
    }
  }

  if (rows.length === 0) {
    const perf = payload.product_performance ?? payload.productPerformance;
    if (Array.isArray(perf) && perf.length > 0) {
      rows = extractSavedTestReportsFromProductRowList(perf);
    }
  }

  return dedupeTestReportRows(rows);
}

export function extractRenewProductPerformanceTestReportsFromPost(
  response: unknown
): RenewProductPerformanceTestReportRow[] {
  if (!response || typeof response !== "object") return [];
  const root = response as Record<string, unknown>;
  const data =
    root.data && typeof root.data === "object" && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root;
  const meta =
    root.meta && typeof root.meta === "object" && !Array.isArray(root.meta)
      ? (root.meta as Record<string, unknown>)
      : null;

  if (Array.isArray(data.testReports)) {
    return filterPopulatedRows(data.testReports.map(mapTestReportRow));
  }
  if (meta && Array.isArray(meta.testReports)) {
    return filterPopulatedRows(meta.testReports.map(mapTestReportRow));
  }
  return extractRenewProductPerformanceTestReports(data);
}

export function hydrateRenewProductPerformanceTableRows(
  apiPayload: Record<string, unknown>
): RenewProductPerformanceTestReportRow[] {
  return extractRenewProductPerformanceTestReports(apiPayload);
}

export function collectRenewProductPerformanceDocumentIds(
  savedIds: number[],
  docs: Array<Record<string, unknown>>
): number[] {
  const fromDocs = docs
    .map((d) => Number(d.productDocumentId))
    .filter((id) => Number.isFinite(id) && id > 0);
  return [...new Set([...savedIds, ...fromDocs])].sort((a, b) => a - b);
}

function collectDocumentsFromRenewRows(payload: Record<string, unknown>): Array<Record<string, unknown>> {
  const rawRows = payload.rows;
  if (!Array.isArray(rawRows)) return [];

  const docs: Array<Record<string, unknown>> = [];
  for (const item of rawRows) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    for (const key of ["documents", "product_performance_documents", "testReportDocuments"]) {
      const arr = rec[key];
      if (Array.isArray(arr)) docs.push(...(arr as Array<Record<string, unknown>>));
    }
  }
  return docs;
}

export function extractRenewProductPerformanceDocumentIds(
  payload: Record<string, unknown>
): number[] {
  const fromRoot = getPerformanceDocs(payload);
  const fromRows = collectDocumentsFromRenewRows(payload).filter((doc) => {
    const form = String(doc.documentForm ?? "").toLowerCase();
    return !form || form.includes("product_performance") || form.includes("test_report");
  });
  const docs = fromRoot.length > 0 ? fromRoot : fromRows;
  return docs
    .map((d) => Number(d.productDocumentId))
    .filter((id) => Number.isFinite(id) && id > 0);
}

export function assertRenewProductPerformancePostSuccess(response: unknown): void {
  if (!response || typeof response !== "object") return;
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(pickString(root.message) || "Failed to save product performance");
  }
}
