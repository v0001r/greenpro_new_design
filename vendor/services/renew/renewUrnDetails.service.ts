import { enrichVendorRenewUrnDetails } from '@/lib/renew/enrichRenewUrnDetails';
import { isPlantArray, isProductDetailRow } from '@/lib/renew/renewDetailsShape';
import api from '@/utils/api';

export type RenewContext = {
  urnNo: string;
  urnStatus: number;
  productRenewStatus: number;
  vendorId?: string;
  manufacturerId?: string;
  renewalCycleId?: string;
  activeRenewalCycle?: Record<string, unknown>;
};

export type VendorRenewUrnDetailsResult = {
  items: Array<Record<string, unknown>>;
  productDetailsList: Array<Record<string, unknown>>;
  renewContext: RenewContext | null;
  siteVisits: unknown[];
  rawRoot: Record<string, unknown>;
  requestedIncludeFull?: boolean;
};

type ApiBody = {
  success?: boolean;
  message?: string;
  data?: unknown;
};

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

function parseNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function unwrapDetailsRoot(response: unknown): Record<string, unknown> {
  if (!response || typeof response !== 'object') return {};
  const envelope = response as ApiBody & Record<string, unknown>;
  if (envelope.success === false) {
    throw new Error(envelope.message || 'Renew URN details request failed');
  }

  const data = envelope.data ?? envelope.item;
  const merged: Record<string, unknown> = { ...envelope };

  if (Array.isArray(data)) {
    if (isPlantArray(data)) {
      merged.plants = envelope.plants ?? data;
      const productList = envelope.product_details_list ?? envelope.productDetailsList;
      if (Array.isArray(productList)) {
        merged.product_details_list = productList;
      }
    } else {
      merged.data = data;
      merged.product_details_list =
        envelope.product_details_list ?? envelope.productDetailsList ?? data;
    }
    return merged;
  }

  const dataRecord = toRecord(data);
  if (dataRecord) {
    return { ...envelope, ...dataRecord };
  }
  return toRecord(envelope) ?? {};
}

function extractDetailItems(root: Record<string, unknown>): Array<Record<string, unknown>> {
  const candidates = [
    root.product_details_list,
    root.productDetailsList,
    root.data,
  ];
  for (const listRaw of candidates) {
    if (!Array.isArray(listRaw) || listRaw.length === 0) continue;
    const rows = listRaw.filter((row) => row && typeof row === 'object') as Array<Record<string, unknown>>;
    if (isPlantArray(rows)) continue;
    if (rows.some(isProductDetailRow)) {
      return rows.filter(isProductDetailRow);
    }
    return rows;
  }
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    return [root.data as Record<string, unknown>];
  }
  return [];
}

function parseRenewContext(root: Record<string, unknown>, urnNo: string): RenewContext | null {
  const ctx = toRecord(root.renewContext) ?? toRecord(root.renew_context);
  if (!ctx) return null;

  const activeCycle =
    toRecord(ctx.activeRenewalCycle) ??
    toRecord(ctx.active_renewal_cycle) ??
    toRecord(ctx.activeRenewCycle);

  const renewalCycleId = pickString(
    ctx.renewalCycleId,
    ctx.renewal_cycle_id,
    activeCycle?.id,
    activeCycle?._id,
    activeCycle?.renewalCycleId
  );

  return {
    urnNo: pickString(ctx.urnNo, ctx.urn_no, urnNo),
    urnStatus: parseNumber(ctx.urnStatus ?? ctx.urn_status),
    productRenewStatus: parseNumber(ctx.productRenewStatus ?? ctx.product_renew_status),
    vendorId: pickString(ctx.vendorId, ctx.vendor_id) || undefined,
    manufacturerId: pickString(ctx.manufacturerId, ctx.manufacturer_id) || undefined,
    renewalCycleId: renewalCycleId || undefined,
    activeRenewalCycle: activeCycle ?? undefined,
  };
}

export type RenewDetailsInclude = 'summary' | 'full';

export type GetVendorRenewUrnDetailsOptions = {
  /** When false (default), skip 4 extra section GETs — much faster initial load; tabs fetch their own section. */
  enrich?: boolean;
  /** `full` = one-shot workspace load (quick-view fields + all process sections). */
  include?: RenewDetailsInclude;
};

export async function getVendorRenewUrnDetails(
  urnNo: string,
  renewalCycleId?: string | null,
  options?: GetVendorRenewUrnDetailsOptions
): Promise<VendorRenewUrnDetailsResult> {
  const trimmed = urnNo.trim();
  const includeFull = options?.include === 'full';
  const params: Record<string, string | number> = { _t: Date.now() };
  const trimmedCycle = renewalCycleId?.trim();
  if (trimmedCycle) params.renewalCycleId = trimmedCycle;
  if (includeFull) params.include = 'full';

  const path = `/renew/details/${encodeURIComponent(trimmed)}`;
  const response = await api.get<unknown>(path, { params });

  const root = unwrapDetailsRoot(response);
  const items = extractDetailItems(root);
  const listRaw = root.product_details_list ?? root.productDetailsList;
  const productDetailsList = Array.isArray(listRaw)
    ? (listRaw.filter((row) => row && typeof row === 'object') as Array<Record<string, unknown>>)
    : items;

  const siteVisitsRaw = root.siteVisits ?? root.site_visits;
  const siteVisits = Array.isArray(siteVisitsRaw) ? siteVisitsRaw : [];

  const base: VendorRenewUrnDetailsResult = {
    items,
    productDetailsList,
    renewContext: parseRenewContext(root, trimmed),
    siteVisits,
    rawRoot: root,
    requestedIncludeFull: includeFull,
  };

  if (options?.enrich === true) {
    return enrichVendorRenewUrnDetails(trimmed, base);
  }
  return base;
}

export function toRenewDetailsShape(
  details: VendorRenewUrnDetailsResult | null | undefined
): { items: Array<Record<string, unknown>>; rawRoot: Record<string, unknown> } | null {
  if (!details) return null;
  return { items: details.items, rawRoot: details.rawRoot };
}
