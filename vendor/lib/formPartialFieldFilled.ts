/** Any non-empty cell in a two-column measures / product-reference row. */
export function rowHasAnyTextCell(
  row: Record<string, unknown> | null | undefined,
  keys: string[]
): boolean {
  if (!row) return false;
  return keys.some((key) => String(row[key] ?? '').trim().length > 0);
}

export function anyMeasureBenefitRowFilled(
  rows: Array<{ measuresImplemented?: string; benefitsAchieved?: string }> | null | undefined
): boolean {
  return (rows ?? []).some((row) =>
    rowHasAnyTextCell(row as Record<string, unknown>, ['measuresImplemented', 'benefitsAchieved'])
  );
}

export function anyProductReferenceRowFilled(
  rows: Array<{ productName?: string; testReportReference?: string }> | null | undefined
): boolean {
  return (rows ?? []).some((row) =>
    rowHasAnyTextCell(row as Record<string, unknown>, ['productName', 'testReportReference'])
  );
}

export function anyTestReportRowFilled(
  rows: Array<{ productName?: string; testReportFileName?: string }> | null | undefined,
  defaultProductName?: string
): boolean {
  const defaultName = String(defaultProductName ?? '').trim().toLowerCase();
  return (rows ?? []).some((row) => {
    if (String(row?.testReportFileName ?? '').trim()) return true;
    const productName = String(row?.productName ?? '').trim();
    if (!productName) return false;
    if (!defaultName) return true;
    return productName.toLowerCase() !== defaultName;
  });
}
