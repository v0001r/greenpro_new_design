export type UrnSiteVisit = {
  id: string;
  urnNo: string;
  name: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  auditType: string | null;
  auditConductedOn: string | null;
  conductedBy: string | null;
};

export type UrnSiteVisitsListResult = {
  rows: UrnSiteVisit[];
  total: number;
  page: number;
  limit: number;
};

function pickString(row: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (value != null && value !== '' && String(value).trim()) return String(value).trim();
  }
  return '';
}

function pickNullableString(row: Record<string, unknown>, ...keys: string[]): string | null {
  const value = pickString(row, ...keys);
  return value || null;
}

export function formatUrnSiteVisitDate(value: string | null | undefined): string {
  if (!value?.trim()) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function parseUrnSiteVisit(raw: unknown): UrnSiteVisit | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const id = pickString(row, '_id', 'id');
  if (!id) return null;
  return {
    id,
    urnNo: pickString(row, 'urnNo', 'urn_no'),
    name: pickString(row, 'name'),
    addressLine1: pickString(row, 'addressLine1', 'address_line1', 'address1'),
    addressLine2: pickString(row, 'addressLine2', 'address_line2', 'address2'),
    city: pickString(row, 'city'),
    state: pickString(row, 'state'),
    postalCode: pickString(row, 'postalCode', 'postal_code', 'zip'),
    country: pickString(row, 'country'),
    auditType: pickNullableString(row, 'auditType', 'audit_type'),
    auditConductedOn: pickNullableString(row, 'auditConductedOn', 'audit_conducted_on'),
    conductedBy: pickNullableString(row, 'conductedBy', 'conducted_by'),
  };
}

function extractRowsArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as Record<string, unknown>;
  for (const key of ['items', 'rows', 'siteVisits', 'site_visits', 'data']) {
    const candidate = obj[key];
    if (Array.isArray(candidate)) return candidate;
  }
  return [];
}

/** Read `siteVisits` / `site_visits` from vendor `GET /products/details/{urn}` payload. */
export function extractSiteVisitsFromUrnDetails(source: unknown): UrnSiteVisit[] {
  if (!source || typeof source !== 'object') return [];
  const root = source as Record<string, unknown>;
  for (const key of ['siteVisits', 'site_visits']) {
    const candidate = root[key];
    if (!Array.isArray(candidate)) continue;
    return candidate
      .map((item) => parseUrnSiteVisit(item))
      .filter((row): row is UrnSiteVisit => row !== null);
  }
  return [];
}

export function parseUrnSiteVisitsListResponse(data: unknown): UrnSiteVisitsListResult {
  const root = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  const envelope = root.data !== undefined && !Array.isArray(root.data) ? root : root;
  const payload =
    envelope.data !== undefined && typeof envelope.data === 'object' && !Array.isArray(envelope.data)
      ? (envelope.data as Record<string, unknown>)
      : envelope;

  const rowsSource = Array.isArray(envelope.data) ? envelope.data : extractRowsArray(payload);

  const rows = rowsSource
    .map((item) => parseUrnSiteVisit(item))
    .filter((row): row is UrnSiteVisit => row !== null);

  const total = Number(root.total ?? payload.total ?? envelope.total ?? rows.length);
  const page = Number(root.page ?? payload.page ?? envelope.page ?? 1) || 1;
  const limit = Number(root.limit ?? payload.limit ?? envelope.limit ?? 10) || 10;

  return {
    rows,
    total: Number.isFinite(total) ? total : rows.length,
    page: Number.isFinite(page) ? page : 1,
    limit: Number.isFinite(limit) ? limit : 10,
  };
}
