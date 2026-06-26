import {
  DEFAULT_HAZARDOUS_TABLE_ROW,
  type HazardousProductRow,
  hazardousRowsFromFormTable,
  mergeOrphanHalfProductRows,
  parseHazardousSavedTableRowsFromStorage,
} from './rawMaterialsHazardousSubmit';

type FormaldehydeProductApiRow = {
  productsName?: string;
  productsTestReport?: string;
  productsTestReportFileName?: string;
};

const FORMALDEHYDE_PRODUCT_KEYS = [
  'raw_materials_elimination_of_formaldehyde',
  'raw_materials_formaldehyde_elimination',
] as const;

const FORMALDEHYDE_DOCUMENT_KEYS = [
  'raw_materials_elimination_of_formaldehyde_documents',
  'raw_materials_formaldehyde_elimination_documents',
] as const;

/** GET may return one document object or an array — normalize before `.filter` / `.map`. */
export function formaldehydeDocumentListFromUrn(urnData: unknown): Array<Record<string, unknown>> {
  if (!urnData || typeof urnData !== 'object') return [];
  const record = urnData as Record<string, unknown>;
  for (const key of FORMALDEHYDE_DOCUMENT_KEYS) {
    const value = record[key];
    if (value == null) continue;
    if (Array.isArray(value)) {
      return value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object');
    }
    if (typeof value === 'object') {
      return [value as Record<string, unknown>];
    }
  }
  return [];
}

export function isFormaldehydeTestReportDoc(doc: unknown): boolean {
  if (!doc || typeof doc !== 'object') return false;
  const record = doc as Record<string, unknown>;
  const sub = String(record.documentFormSubsection ?? record.document_form_subsection ?? '')
    .trim()
    .toLowerCase();
  if (!sub) return true;
  return sub === 'supporting_documents' || sub === 'products_test_report';
}

export function formaldehydeTestReportDocsFromUrn(urnData: unknown): Array<Record<string, unknown>> {
  return formaldehydeDocumentListFromUrn(urnData).filter(isFormaldehydeTestReportDoc);
}

export function formaldehydeDocumentLink(doc: Record<string, unknown>): string {
  return String(doc.documentLink ?? doc.document_url ?? doc.link ?? '').trim();
}

export function formaldehydeDocumentOriginalName(doc: Record<string, unknown>): string {
  return String(
    doc.documentOriginalName ?? doc.originalName ?? doc.name ?? doc.documentName ?? 'Document'
  ).trim();
}

function formaldehydeProductsFromUrnRecord(urnData: unknown): FormaldehydeProductApiRow[] {
  if (!urnData || typeof urnData !== 'object') return [];
  const record = urnData as Record<string, unknown>;
  for (const key of FORMALDEHYDE_PRODUCT_KEYS) {
    const value = record[key];
    if (value == null) continue;
    if (Array.isArray(value)) {
      if (value.length > 0) return value as FormaldehydeProductApiRow[];
      continue;
    }
    if (typeof value === 'object') {
      return [value as FormaldehydeProductApiRow];
    }
  }
  return [];
}

export function formaldehydeProductRowsFromUrn(urnData: unknown): HazardousProductRow[] {
  const products = formaldehydeProductsFromUrnRecord(urnData);
  if (products.length === 0) return [];
  const mapped = products
    .map((item) => ({
      productName: String(item?.productsName ?? '').trim(),
      testReportReference: String(
        item?.productsTestReport ?? item?.productsTestReportFileName ?? ''
      ).trim(),
    }))
    .filter((row) => row.productName || row.testReportReference);
  return mergeOrphanHalfProductRows(mapped);
}

/** Prefer last save snapshot; otherwise merged API rows (not split half-rows). */
export function formaldehydeProductRowsForFormRestore(
  urnData: unknown,
  savedTableRowsJson: string | null
): HazardousProductRow[] {
  const fromSave = parseHazardousSavedTableRowsFromStorage(savedTableRowsJson);
  if (fromSave !== null) return fromSave;

  const fromApi = formaldehydeProductRowsFromUrn(urnData);
  return fromApi.length > 0 ? fromApi : [DEFAULT_HAZARDOUS_TABLE_ROW];
}

export function buildFormaldehydeRowsForSubmit(input: {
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

export { hazardousRowsFromFormTable as formaldehydeRowsFromFormTable };
