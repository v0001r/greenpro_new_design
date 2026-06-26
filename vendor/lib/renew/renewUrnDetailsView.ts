import {
  buildCertifiedEoiSet,
  filterPlantsToCertifiedEois,
  filterRenewEligibleProducts,
  isRenewEligibleProduct,
} from '@/lib/renew/renewEligibleProducts';
import {
  hasDisplayablePlantData,
  isPlantArray,
  normalizePlantRow,
} from '@/lib/renew/renewDetailsShape';
import { pickRenewPaymentFromPayments } from '@/lib/renew/payments';
import type { VendorRenewUrnDetailsResult } from '@/services/renew/renewUrnDetails.service';

function readRenewalFeeAmount(
  payments: unknown[],
  renewalCycleId?: string | null
): number {
  const row = pickRenewPaymentFromPayments(payments, renewalCycleId);
  if (!row) return 0;
  const n = Number(row.quoteTotal ?? row.totalAmount ?? row.quoteAmount ?? row.quotedAmount);
  return Number.isFinite(n) ? n : 0;
}

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pickString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function normalizeProductRow(row: Record<string, unknown>): Record<string, unknown> {
  const nested = toRecord(row.product_details) ?? toRecord(row.productDetails);
  if (!nested) return row;
  return { ...row, ...nested };
}

function normalizeProductRows(list: Array<Record<string, unknown>>): Array<Record<string, unknown>> {
  return filterRenewEligibleProducts(list.map(normalizeProductRow));
}

function readPlantsArray(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value) || value.length === 0) return [];
  return value
    .filter((p) => p && typeof p === 'object')
    .map((p) => normalizePlantRow(p as Record<string, unknown>))
    .filter(hasDisplayablePlantData);
}

function readPlantsFromRow(row: Record<string, unknown> | null): Array<Record<string, unknown>> {
  if (!row) return [];

  const fromPlantsKey = readPlantsArray(row.plants);
  if (fromPlantsKey.length > 0) return fromPlantsKey;

  const dataArr = row.data;
  if (isPlantArray(dataArr)) return readPlantsArray(dataArr);

  const mpUnits =
    row.process_mp_manufacturing_units ?? row.process_renew_mp_manufacturing_units;
  if (Array.isArray(mpUnits) && mpUnits.length > 0) {
    return mpUnits
      .filter((u) => u && typeof u === 'object')
      .map((u) => normalizePlantRow(u as Record<string, unknown>))
      .filter(hasDisplayablePlantData);
  }
  return [];
}

function isRenewEligibleDetailsItem(item: Record<string, unknown>): boolean {
  const nested = toRecord(item.product_details) ?? toRecord(item.productDetails);
  const row = nested ?? item;
  return isRenewEligibleProduct(row);
}

function collectCertifiedPlants(details: VendorRenewUrnDetailsResult): Array<Record<string, unknown>> {
  const seen = new Set<string>();
  const out: Array<Record<string, unknown>> = [];

  const push = (rows: Array<Record<string, unknown>>) => {
    for (const row of rows) {
      const key = String(
        row.productPlantId ??
          `${row.eoiNo ?? ''}-${row.plantName ?? ''}-${row.plantLocation ?? ''}`
      );
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(row);
    }
  };

  for (const item of details.items) {
    const rec = toRecord(item);
    if (!rec || !isRenewEligibleDetailsItem(rec)) continue;
    push(readPlantsFromRow(rec));
    push(readPlantsArray(rec.plants));
  }

  if (out.length === 0 && details.items.length === 0) {
    const root = toRecord(details.rawRoot) ?? {};
    const rootProduct = toRecord(root.product_details) ?? root;
    if (isRenewEligibleProduct(rootProduct)) {
      push(readPlantsFromRow(root));
    }
  }

  return out;
}

function readPaymentsFromRow(row: Record<string, unknown> | null): unknown[] {
  if (!row) return [];
  const out: unknown[] = [];
  const single = row.payment;
  if (single && typeof single === 'object') out.push(single);
  const payments = row.payments;
  if (Array.isArray(payments)) out.push(...payments);
  return out;
}

function collectDocuments(...sources: Array<Record<string, unknown> | null>): unknown[] {
  const keys = [
    'all_renew_product_documents',
    'process_manufacturing_documents',
    'process_waste_management_documents',
    'process_innovation_documents',
    'process_product_performance_documents',
    'product_performance_documents',
  ];
  const seen = new Set<string>();
  const out: unknown[] = [];

  for (const source of sources) {
    if (!source) continue;
    for (const key of keys) {
      const arr = source[key];
      if (!Array.isArray(arr)) continue;
      for (const doc of arr) {
        if (!doc || typeof doc !== 'object') continue;
        const row = doc as Record<string, unknown>;
        const id = String(
          row.productDocumentId ??
            row.product_document_id ??
            row.documentId ??
            row._id ??
            `${key}-${out.length}`
        );
        if (seen.has(id)) continue;
        seen.add(id);
        out.push(doc);
      }
    }
  }
  return out;
}

export type RenewUrnDetailsView = {
  categoryName: string;
  manufacturerName: string;
  products: Array<Record<string, unknown>>;
  plants: Array<Record<string, unknown>>;
  payments: unknown[];
  documents: unknown[];
  productDetails: Record<string, unknown>;
  renewalFee: number;
};

export function buildRenewUrnDetailsView(
  details: VendorRenewUrnDetailsResult | null | undefined,
  renewalCycleId?: string | null
): RenewUrnDetailsView | null {
  if (!details) return null;

  const root = details.rawRoot ?? {};
  const primary = details.items[0] ?? root;
  const rootRecord = toRecord(root) ?? {};
  const primaryRecord = toRecord(primary) ?? rootRecord;

  const category =
    toRecord(rootRecord.category) ??
    toRecord(primaryRecord.category) ??
    toRecord(toRecord(primaryRecord.product_details)?.category);

  const manufacturer =
    toRecord(rootRecord.manufacturer) ??
    toRecord(primaryRecord.manufacturer) ??
    toRecord(rootRecord.manufacturing_details) ??
    toRecord(primaryRecord.manufacturing_details);

  const productList =
    details.productDetailsList.length > 0
      ? details.productDetailsList
      : details.items.length > 0
        ? details.items
        : [];

  const products = normalizeProductRows(productList);
  const certifiedEois = buildCertifiedEoiSet(products, details.items);
  const plants = filterPlantsToCertifiedEois(collectCertifiedPlants(details), certifiedEois);

  const payments =
    readPaymentsFromRow(rootRecord).length > 0
      ? readPaymentsFromRow(rootRecord)
      : readPaymentsFromRow(primaryRecord);

  const documents = collectDocuments(rootRecord, primaryRecord, ...details.items.map(toRecord).filter(Boolean) as Array<Record<string, unknown>>);

  const productDetails =
    toRecord(primaryRecord.product_details) ??
    toRecord(primaryRecord.productDetails) ??
    products[0] ??
    primaryRecord;

  const categoryName = pickString(
    category?.categoryName,
    category?.category_name,
    category?.name,
    productDetails.categoryName,
    productDetails.category_name
  );

  const manufacturerName = pickString(
    manufacturer?.manufacturerName,
    manufacturer?.manufacturer_name,
    manufacturer?.name
  );

  return {
    categoryName: categoryName || '—',
    manufacturerName: manufacturerName || '—',
    products,
    plants,
    payments,
    documents,
    productDetails,
    renewalFee: readRenewalFeeAmount(payments, renewalCycleId),
  };
}
