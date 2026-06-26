export type HazardousProductRow = {
  productName: string;
  testReportReference: string;
};

type HazardousProductApiRow = {
  productsName?: string;
  productsTestReport?: string;
  productsTestReportFileName?: string;
  productName?: string;
  product_name?: string;
  testReportFileName?: string;
  test_report_file_name?: string;
  fileName?: string;
  file_name?: string;
};

function hasText(value: unknown): boolean {
  return String(value ?? '').trim().length > 0;
}

function fileNameStem(name: string): string {
  const trimmed = String(name || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\.[^.]+$/, '').toLowerCase();
}

function hazardousDocumentsFromUrn(urnData: unknown): Array<{ documentOriginalName?: string; originalName?: string; documentName?: string }> {
  const docs = (urnData as { raw_materials_hazardous_products_documents?: unknown[] })
    ?.raw_materials_hazardous_products_documents;
  return Array.isArray(docs) ? (docs as Array<{ documentOriginalName?: string; originalName?: string; documentName?: string }>) : [];
}

/** Test-report rows in the hazardous upload table (API may omit documentFormSubsection). */
export function isRawMaterialsHazardousTestReportDoc(doc: unknown): boolean {
  if (!doc || typeof doc !== 'object') return false;
  const record = doc as Record<string, unknown>;
  const sub = String(record.documentFormSubsection ?? record.document_form_subsection ?? '')
    .trim()
    .toLowerCase();
  if (!sub) return true;
  return sub === 'products_test_report';
}

export function hazardousTestReportDocsFromUrn(urnData: unknown): Array<Record<string, unknown>> {
  const docs = (urnData as { raw_materials_hazardous_products_documents?: unknown[] })
    ?.raw_materials_hazardous_products_documents;
  if (!Array.isArray(docs)) return [];
  return docs.filter((doc) => isRawMaterialsHazardousTestReportDoc(doc)) as Array<Record<string, unknown>>;
}

function mapApiProductRows(items: HazardousProductApiRow[]): HazardousProductRow[] {
  return items
    .map((item) => ({
      productName: String(
        item?.productsName ?? item?.productName ?? item?.product_name ?? ''
      ).trim(),
      testReportReference: String(
        item?.productsTestReport ??
          item?.productsTestReportFileName ??
          item?.testReportFileName ??
          item?.test_report_file_name ??
          item?.fileName ??
          item?.file_name ??
          ''
      ).trim(),
    }))
    .filter((row) => row.productName || row.testReportReference);
}

/**
 * Backend may return one DB row per POST when name/report were saved separately.
 * Merge adjacent name-only + report-only rows into a single table row for the UI.
 */
export function mergeOrphanHalfProductRows(rows: HazardousProductRow[]): HazardousProductRow[] {
  const result: HazardousProductRow[] = [];
  let pending: HazardousProductRow | null = null;

  for (const row of rows) {
    const hasName = hasText(row.productName);
    const hasReport = hasText(row.testReportReference);

    if (hasName && hasReport) {
      if (pending) {
        result.push(pending);
        pending = null;
      }
      result.push(row);
      continue;
    }

    if (hasName && !hasReport) {
      if (pending) result.push(pending);
      pending = { ...row };
      continue;
    }

    if (!hasName && hasReport) {
      if (pending && hasText(pending.productName) && !hasText(pending.testReportReference)) {
        result.push({
          productName: pending.productName,
          testReportReference: row.testReportReference,
        });
        pending = null;
      } else {
        result.push(row);
      }
      continue;
    }
  }

  if (pending) result.push(pending);
  return result;
}

/** Map API product rows to form rows (non-empty cells only). */
export function hazardousProductRowsFromUrn(urnData: unknown): HazardousProductRow[] {
  const products = (urnData as { raw_materials_hazardous_products?: HazardousProductApiRow[] })
    ?.raw_materials_hazardous_products;
  if (!Array.isArray(products)) return [];
  return mergeOrphanHalfProductRows(mapApiProductRows(products));
}

/**
 * Rows created only so multipart can attach files — do not show in the metadata table.
 * Heuristic: reference stem matches a saved document name and product name is blank or URN default.
 */
function isDefaultAttachProductName(name: string, fallbackProductName?: string): boolean {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return true;
  if (normalized === 'product') return true;
  const fallback = String(fallbackProductName || '').trim().toLowerCase();
  return Boolean(fallback && normalized === fallback);
}

/** True when API row exists only to attach an upload (not vendor metadata table input). */
export function isFileOnlyStubHazardousProductRow(
  row: HazardousProductRow,
  urnData: unknown,
  fallbackProductName?: string
): boolean {
  const refStem = fileNameStem(row.testReportReference);
  if (!refStem) return false;

  const docStems = hazardousDocumentsFromUrn(urnData).map((doc) =>
    fileNameStem(doc.documentOriginalName || doc.originalName || doc.documentName || '')
  );
  if (docStems.some((stem) => stem && stem === refStem)) {
    return isDefaultAttachProductName(row.productName, fallbackProductName);
  }

  const products = (urnData as { raw_materials_hazardous_products?: HazardousProductApiRow[] })
    ?.raw_materials_hazardous_products;
  const apiItem = Array.isArray(products)
    ? products.find((item) => {
        const report = String(item?.productsTestReport ?? item?.productsTestReportFileName ?? '').trim();
        return fileNameStem(report) === refStem;
      })
    : undefined;

  if (apiItem) {
    const report = String(apiItem.productsTestReport ?? '').trim();
    const fileName = String(apiItem.productsTestReportFileName ?? '').trim();
    if (
      report &&
      fileName &&
      fileNameStem(report) === fileNameStem(fileName) &&
      isDefaultAttachProductName(row.productName, fallbackProductName) &&
      hazardousDocumentsFromUrn(urnData).length > 0
    ) {
      return true;
    }
  }

  return false;
}

export const DEFAULT_HAZARDOUS_TABLE_ROW: HazardousProductRow = {
  productName: '',
  testReportReference: '',
};

/** Persist last table snapshot after save so refresh does not reload stale API product rows. */
export function parseHazardousSavedTableRowsFromStorage(raw: string | null): HazardousProductRow[] | null {
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [DEFAULT_HAZARDOUS_TABLE_ROW];
    const rows = parsed
      .map((row: { productName?: string; testReportReference?: string }) => ({
        productName: String(row?.productName ?? '').trim(),
        testReportReference: String(row?.testReportReference ?? '').trim(),
      }))
      .filter((row) => row.productName || row.testReportReference);
    return rows.length > 0 ? rows : [DEFAULT_HAZARDOUS_TABLE_ROW];
  } catch {
    return null;
  }
}

export function serializeHazardousTableRowsForStorage(rows: HazardousProductRow[]): string {
  return JSON.stringify(hazardousRowsFromFormTable(rows));
}

/**
 * Rows to show in the metadata table on load — always from GET `raw_materials_hazardous_products`
 * (file-only attach stubs excluded). One empty row when the API has no displayable products.
 */
export function hazardousProductRowsForFormRestore(
  urnData: unknown,
  fallbackProductName?: string
): HazardousProductRow[] {
  const fromApi = hazardousProductRowsFromUrnForDisplay(urnData, fallbackProductName);
  return fromApi.length > 0 ? fromApi : [DEFAULT_HAZARDOUS_TABLE_ROW];
}

/** Product table hydrate source — excludes file-only stub rows; uploads stay in document table. */
export function hazardousProductRowsFromUrnForDisplay(
  urnData: unknown,
  fallbackProductName?: string
): HazardousProductRow[] {
  return hazardousProductRowsFromUrn(urnData).filter(
    (row) => !isFileOnlyStubHazardousProductRow(row, urnData, fallbackProductName)
  );
}

type HazardousDetailsRecord = {
  details?: string;
  eoiNo?: string;
  urnNo?: string;
};

/** GET may return `raw_materials_hazardous` as an object or an array with one row. */
export function extractHazardousDetailsFromUrn(urnData: unknown): string {
  const raw = (urnData as { raw_materials_hazardous?: HazardousDetailsRecord | HazardousDetailsRecord[] })
    ?.raw_materials_hazardous;
  if (!raw) return '';
  if (Array.isArray(raw)) {
    return String(raw[0]?.details ?? '').trim();
  }
  return String(raw.details ?? '').trim();
}

/** Rows to POST from the form table (partial cells allowed). */
export function hazardousRowsFromFormTable(
  rows: HazardousProductRow[]
): HazardousProductRow[] {
  return rows
    .map((row) => ({
      productName: String(row.productName || '').trim(),
      testReportReference: String(row.testReportReference || '').trim(),
    }))
    .filter((row) => row.productName || row.testReportReference);
}

/**
 * When the vendor uploaded files but did not fill the product table, the API still
 * needs one product row to attach files (files do not appear as extra UI rows).
 */

/** True when this save will POST details, product rows, and/or new uploads (not persisted-only). */
export function hasHazardousSubstancesActionableSubmit(input: {
  hazardousDetails: string;
  hazardousRows: HazardousProductRow[];
  stepUploadFiles: File[];
}): boolean {
  if (hasText(input.hazardousDetails)) return true;
  if (hazardousRowsFromFormTable(input.hazardousRows).length > 0) return true;
  if (input.stepUploadFiles.length > 0) return true;
  return false;
}

export function buildHazardousProductRowsForSubmit(input: {
  tableRows: HazardousProductRow[];
  newFiles: File[];
  fallbackProductName?: string;
}): HazardousProductRow[] {
  const fromTable = hazardousRowsFromFormTable(input.tableRows);
  if (fromTable.length > 0) return fromTable;

  if (input.newFiles.length === 0) return [];

  const fallback = String(input.fallbackProductName || '').trim() || 'Product';
  const first = input.newFiles[0];
  const label = first.name.replace(/\.[^.]+$/, '').trim() || first.name;
  return [{ productName: fallback, testReportReference: label }];
}
