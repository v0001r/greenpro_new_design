import { getBackendApiOrigin } from '@/lib/apiEnv';

export type ManufacturingUnitGroup = {
  eoiNo: string;
  productName: string;
  units: Array<{ plantName?: string; plantLocation?: string; stateName?: string }>;
};

export function fileNameFromPath(path?: string): string {
  if (!path) return '';
  try {
    const normalized = String(path).replace(/\\/g, '/');
    const parts = normalized.split('/');
    return parts[parts.length - 1] ?? '';
  } catch {
    return String(path);
  }
}

export function formatQuickViewDocDate(value: unknown): string {
  if (!value) return '—';
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
}

export function resolveQuickViewDocumentUrl(link: unknown): string {
  const raw = String(link ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  const base = getBackendApiOrigin().replace(/\/+$/, '');
  return `${base}/${raw.replace(/^\//, '')}`;
}

export function readPaymentAmountNumeric(
  payments: unknown[] | undefined,
  paymentType: string
): number {
  if (!Array.isArray(payments)) return 0;
  const row = payments.find(
    (p) => String((p as Record<string, unknown>).paymentType ?? '').toLowerCase() === paymentType
  ) as Record<string, unknown> | undefined;
  if (!row) return 0;
  const n = Number(row.quoteTotal ?? row.totalAmount ?? row.quoteAmount);
  return Number.isFinite(n) ? n : 0;
}

export function formatQuickViewAmount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0.00';
  return value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function buildManufacturingUnitGroups(args: {
  plants: Array<Record<string, unknown>>;
  products: Array<Record<string, unknown>>;
  defaultEoi?: string;
  defaultProductName?: string;
}): ManufacturingUnitGroup[] {
  const { plants, products, defaultEoi = '—', defaultProductName = '—' } = args;
  const eoiToProductName = new Map<string, string>();
  for (const pd of products) {
    const eoi = String(pd.eoiNo ?? pd.eoi_no ?? pd.eoiNumber ?? '').trim();
    const name = String(pd.productName ?? pd.product_name ?? '').trim();
    if (eoi) eoiToProductName.set(eoi, name || '—');
  }

  const groups: ManufacturingUnitGroup[] = [];
  const groupIndex = new Map<string, number>();

  for (const unit of plants) {
    const eoiNo = String(unit.eoiNo ?? unit.eoi_no ?? defaultEoi).trim() || defaultEoi;
    const productName = eoiToProductName.get(eoiNo) || defaultProductName;
    const plantName =
      typeof unit.plantName === 'string' && unit.plantName.trim()
        ? unit.plantName.trim()
        : typeof unit.plant_name === 'string' && unit.plant_name.trim()
          ? unit.plant_name.trim()
          : typeof unit.name === 'string' && unit.name.trim()
            ? unit.name.trim()
            : undefined;
    const plantLocation =
      typeof unit.plantLocation === 'string' && unit.plantLocation.trim()
        ? unit.plantLocation.trim()
        : typeof unit.plant_location === 'string' && unit.plant_location.trim()
          ? unit.plant_location.trim()
          : typeof unit.location === 'string' && unit.location.trim()
            ? unit.location.trim()
            : typeof unit.city === 'string' && unit.city.trim()
              ? unit.city.trim()
              : undefined;
    const stateName =
      typeof unit.stateName === 'string' && unit.stateName.trim()
        ? unit.stateName.trim()
        : typeof unit.state_name === 'string' && unit.state_name.trim()
          ? unit.state_name.trim()
          : typeof unit.state === 'string' && unit.state.trim()
            ? unit.state.trim()
            : undefined;

    if (!plantName && !plantLocation) continue;

    const existingIdx = groupIndex.get(eoiNo);
    if (existingIdx === undefined) {
      groupIndex.set(eoiNo, groups.length);
      groups.push({ eoiNo, productName, units: [{ plantName, plantLocation, stateName }] });
    } else {
      groups[existingIdx]?.units.push({ plantName, plantLocation, stateName });
    }
  }

  return groups;
}

export type QuickViewDocumentRow = {
  id: string;
  fileName: string;
  documentUrl: string;
  parameter: string;
  date: string;
};

export function buildQuickViewDocumentRows(docs: unknown[]): QuickViewDocumentRow[] {
  return docs.map((doc, idx) => {
    const row = doc as Record<string, unknown>;
    const link =
      row.previewUrl ??
      row.documentLink ??
      row.document_link ??
      row.document_url ??
      row.link ??
      row.url ??
      '';
    const docUrl = resolveQuickViewDocumentUrl(link);
    const originalName =
      row.documentOriginalName ??
      row.originalName ??
      row.name ??
      row.documentName ??
      fileNameFromPath(docUrl);
    const parameterRaw =
      row.parameter ??
      row.documentParameter ??
      row.documentFormSubsection ??
      row.document_form_subsection ??
      row.documentForm ??
      row.document_form ??
      '—';
    const parameter =
      typeof parameterRaw === 'string'
        ? parameterRaw.replace(/_/g, ' ').replace(/\s+/g, ' ').trim()
        : String(parameterRaw ?? '—');
    const dateValue = row.createdDate ?? row.createdAt ?? row.updatedDate ?? row.updatedAt ?? row.date ?? '';
    const pidForRow = row.productDocumentId ?? row.product_document_id ?? row._id ?? idx;

    return {
      id: String(pidForRow),
      fileName: String(originalName || 'Document'),
      documentUrl: docUrl,
      parameter,
      date: formatQuickViewDocDate(dateValue),
    };
  });
}
