/**
 * Load and merge URN-scoped payments from GET `/payments` into product-details rows.
 * Product-details endpoints may omit `payments` immediately after POST `/payments`.
 */

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function parsePaymentsPayload(data: unknown): Array<Record<string, unknown>> {
  let rows: unknown[] = [];
  if (Array.isArray(data)) {
    rows = data;
  } else {
    const o = toRecord(data);
    if (!o) return [];
    const root =
      o.data && typeof o.data === "object" && !Array.isArray(o.data)
        ? (o.data as Record<string, unknown>)
        : o;
    if (Array.isArray(o.data)) rows = o.data;
    else if (Array.isArray(root.data)) rows = root.data;
    else if (Array.isArray(root.payments)) rows = root.payments;
    else if (Array.isArray(root.items)) rows = root.items;
    else if (Array.isArray(root.result)) rows = root.result;
  }
  return rows
    .map((row) => toRecord(row))
    .filter((row): row is Record<string, unknown> => row !== null);
}

export function paymentRowUrn(row: Record<string, unknown>): string {
  const raw =
    row.urnNo ??
    row.urn_number ??
    row.urn ??
    row.urnNumber ??
    row.productUrn ??
    row.product_urn;
  return typeof raw === "string" ? raw.trim() : "";
}

export function filterPaymentsByUrn(
  rows: Array<Record<string, unknown>>,
  urnNo: string
): Array<Record<string, unknown>> {
  const target = urnNo.trim().toLowerCase();
  if (!target) return [];
  return rows.filter((row) => paymentRowUrn(row).toLowerCase() === target);
}

function paymentDedupeKey(row: Record<string, unknown>): string {
  return [
    String(row._id ?? ""),
    String(row.paymentId ?? ""),
    String(row.paymentType ?? row.feeType ?? row.feeTypeLabel ?? ""),
    String(row.paymentReferenceNo ?? row.referenceNo ?? ""),
    String(row.quoteTotal ?? row.totalAmount ?? ""),
    String(row.paymentStatus ?? row.status ?? ""),
  ].join("|");
}

export function mergePaymentsIntoDetailItems<T extends { payments?: Array<Record<string, unknown>> }>(
  items: T[],
  payments: Array<Record<string, unknown>>
): T[] {
  if (payments.length === 0) return items;

  const mergeLists = (existing: Array<Record<string, unknown>> | undefined) => {
    const seen = new Set<string>();
    const out: Array<Record<string, unknown>> = [];
    for (const row of [...(existing ?? []), ...payments]) {
      const key = paymentDedupeKey(row);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(row);
    }
    return out;
  };

  if (items.length === 0) {
    return [{ payments: mergeLists(undefined) } as T];
  }

  return items.map((item) => ({
    ...item,
    payments: mergeLists(item.payments),
  }));
}

export function extractCreatedPaymentFromResponse(data: unknown): Record<string, unknown> | null {
  const root = toRecord(data);
  if (!root) return null;
  const candidates = [
    root,
    toRecord(root.data),
    toRecord(root.payment),
    Array.isArray(root.data) ? toRecord(root.data[0]) : null,
  ].filter((c): c is Record<string, unknown> => c !== null);

  for (const row of candidates) {
    const hasType =
      typeof row.paymentType === "string" ||
      typeof row.feeType === "string" ||
      typeof row.feeTypeLabel === "string";
    const hasAmount =
      row.quoteTotal != null ||
      row.totalAmount != null ||
      row.quoteAmount != null ||
      row.quotedAmount != null;
    if (hasType || hasAmount) return row;
  }
  return null;
}
