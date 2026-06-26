export type ProhibitedSolventsProductFormRow = {
  productName: string;
  testReportReference: string;
};

export type ProhibitedSolventsProductApiRow = {
  productsName: string;
  productsTestReport: string;
};

/** Rows to POST from the prohibited-solvents product table (partial cells allowed). */
export function prohibitedSolventsProductsFromFormTable(
  rows: ProhibitedSolventsProductFormRow[],
): ProhibitedSolventsProductApiRow[] {
  return rows
    .map((row) => ({
      productsName: String(row.productName || '').trim(),
      productsTestReport: String(row.testReportReference || '').trim(),
    }))
    .filter((row) => row.productsName || row.productsTestReport);
}

export function hasProhibitedSolventsStepActionableSubmit(input: {
  details: string;
  rows: ProhibitedSolventsProductFormRow[];
  uploadCount: number;
}): boolean {
  return (
    String(input.details ?? '').trim().length > 0 ||
    prohibitedSolventsProductsFromFormTable(input.rows).length > 0 ||
    input.uploadCount > 0
  );
}

function prohibitedSolventsRecordFromUrn(urnData: unknown): Record<string, unknown> | null {
  if (!urnData || typeof urnData !== 'object') return null;
  const raw = (urnData as Record<string, unknown>).raw_materials_elimination_of_prohibited_flame_solvents;
  if (!raw) return null;
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row || typeof row !== 'object') return null;
  return row as Record<string, unknown>;
}

function prohibitedSolventsProductRowsFromUrn(urnData: unknown): ProhibitedSolventsProductFormRow[] {
  const products = (
    urnData as { raw_materials_elimination_of_prohibited_flame_solvents_products?: unknown[] }
  )?.raw_materials_elimination_of_prohibited_flame_solvents_products;
  if (!Array.isArray(products)) return [];
  return products
    .map((item) => {
      const row = item as { productsName?: string; productsTestReport?: string };
      return {
        productName: String(row.productsName ?? '').trim(),
        testReportReference: String(row.productsTestReport ?? '').trim(),
      };
    })
    .filter((row) => row.productName || row.testReportReference);
}

/** True when the form differs from persisted URN data (including clearing saved text/rows). */
export function prohibitedSolventsFormDiffersFromPersisted(
  urnData: unknown,
  details: string,
  rows: ProhibitedSolventsProductFormRow[],
): boolean {
  const api = prohibitedSolventsRecordFromUrn(urnData);
  const apiDetails = api ? String(api.details ?? '').trim() : '';
  const formDetails = String(details ?? '').trim();
  if (formDetails !== apiDetails) return true;

  const formRows = prohibitedSolventsProductsFromFormTable(rows).map((row) => ({
    productName: row.productsName,
    testReportReference: row.productsTestReport,
  }));
  const apiRows = prohibitedSolventsProductRowsFromUrn(urnData);
  return JSON.stringify(formRows) !== JSON.stringify(apiRows);
}
