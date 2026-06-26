import {
  getRenewDetailsPrimaryRow,
  type RenewDetailsShape,
} from '@/lib/renew/renewDetailsExtract';
import type { RenewQuickViewData } from '@/services/renew/renewQuickView.service';
import type { VendorRenewUrnDetailsResult } from '@/services/renew/renewUrnDetails.service';

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function buildRenewDetailsReadShape(
  details: VendorRenewUrnDetailsResult | null,
  quickView: RenewQuickViewData | null
): RenewDetailsShape | null {
  if (details?.items?.length) {
    return { items: details.items, rawRoot: details.rawRoot };
  }
  if (details?.rawRoot && typeof details.rawRoot === 'object') {
    return { items: [details.rawRoot], rawRoot: details.rawRoot };
  }
  const qv = quickView as Record<string, unknown> | null;
  const productDetails = qv?.product_details ?? qv?.productDetails;
  if (productDetails && typeof productDetails === 'object' && !Array.isArray(productDetails)) {
    return { items: [productDetails as Record<string, unknown>], rawRoot: qv ?? undefined };
  }
  if (qv) {
    return { items: [qv], rawRoot: qv };
  }
  return null;
}

function collectStatusSources(
  shape: RenewDetailsShape | null,
  quickView: RenewQuickViewData | null
): Record<string, unknown>[] {
  const sources: Record<string, unknown>[] = [];
  const row = getRenewDetailsPrimaryRow(shape);
  if (row) sources.push(row);
  if (shape?.rawRoot && typeof shape.rawRoot === 'object') {
    sources.push(shape.rawRoot);
  }
  for (const item of shape?.items ?? []) {
    if (item && typeof item === 'object') sources.push(item);
  }

  const qv = quickView as Record<string, unknown> | null;
  const productDetails = qv?.product_details ?? qv?.productDetails;
  if (productDetails && typeof productDetails === 'object' && !Array.isArray(productDetails)) {
    sources.push(productDetails as Record<string, unknown>);
  }
  if (qv) sources.push(qv);

  return sources;
}

/** Renew-cycle section saves set these status flags to 1 on vendor Save & Next. */
export function readRenewProcessStatus(
  shape: RenewDetailsShape | null,
  quickView: RenewQuickViewData | null,
  blockKeys: string[],
  statusKey: string
): number {
  for (const source of collectStatusSources(shape, quickView)) {
    if (Number(source[statusKey] ?? 0) === 1) return 1;

    for (const blockKey of blockKeys) {
      const block = toRecord(source[blockKey]);
      if (!block) continue;
      if (Number(block[statusKey] ?? 0) === 1) return 1;
    }
  }

  return 0;
}
