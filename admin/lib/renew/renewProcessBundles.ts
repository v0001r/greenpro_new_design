import type { AdminRenewUrnDetailsResult } from "@/lib/renew/renewUrnDetails.service";
import { readRenewSectionDocuments } from "@/lib/renew/renewDetailsExtract";
import { isRenewEligibleProduct } from "@/lib/renew/renewEligibleProducts";
import {
  dedupeManufacturingDocuments,
  dedupeManufacturingUnits,
  dedupeUrnDocumentRecords,
  pickLatestProcessManufacturing,
  type ManufacturingUnitLike,
  type UrnDocumentRecordLike,
} from "@/lib/processManufacturingAggregate";

export type RenewProcessBundles = {
  processManufacturing: Record<string, unknown> | null;
  processManufacturingDocs: UrnDocumentRecordLike[];
  processManufacturingUnits: ManufacturingUnitLike[];
  processWasteManagement: Record<string, unknown> | null;
  processWasteManagementDocs: UrnDocumentRecordLike[];
  processWasteManagementUnits: ManufacturingUnitLike[];
};

function toRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function pushArray<T>(target: T[], value: unknown): void {
  if (!Array.isArray(value)) return;
  target.push(...(value as T[]));
}

function isRenewEligibleDetailsItem(item: Record<string, unknown>): boolean {
  const nested = toRecord(item.product_details) ?? toRecord(item.productDetails);
  return isRenewEligibleProduct((nested ?? item) as Record<string, unknown>);
}

/** Match vendor renew tab: one MP array per source (prefer process_mp, else process_renew). */
function readMpManufacturingUnitsFromSource(source: Record<string, unknown>): unknown[] {
  const mp = source.process_mp_manufacturing_units;
  if (Array.isArray(mp) && mp.length > 0) return mp;
  const renew = source.process_renew_mp_manufacturing_units;
  if (Array.isArray(renew) && renew.length > 0) return renew;
  return [];
}

/** Match vendor renew tab: one WM array per source (prefer process_wm, else process_renew). */
function readWmManufacturingUnitsFromSource(source: Record<string, unknown>): unknown[] {
  const wm = source.process_wm_manufacturing_units;
  if (Array.isArray(wm) && wm.length > 0) return wm;
  const renew = source.process_renew_wm_manufacturing_units;
  if (Array.isArray(renew) && renew.length > 0) return renew;
  return [];
}

function collectDetailSources(
  urnDetails: AdminRenewUrnDetailsResult | null,
  quickView: Record<string, unknown> | null
): Array<Record<string, unknown>> {
  const sources: Array<Record<string, unknown>> = [];
  const certifiedItems = (urnDetails?.items ?? []).filter((item) =>
    isRenewEligibleDetailsItem(item as unknown as Record<string, unknown>)
  );

  for (const item of certifiedItems) {
    sources.push(item as unknown as Record<string, unknown>);
  }

  if (certifiedItems.length === 0 && urnDetails?.rawRoot) {
    sources.push(urnDetails.rawRoot);
  }

  if (quickView) sources.push(quickView);
  return sources;
}

function docsFromRenewSection(
  urnDetails: AdminRenewUrnDetailsResult | null,
  quickView: Record<string, unknown> | null,
  config: {
    documentFormIncludes: string;
    documentFormAliases?: string[];
    rowDocKeys: string[];
  }
): UrnDocumentRecordLike[] {
  const shape = urnDetails
    ? { items: urnDetails.items as Array<Record<string, unknown>>, rawRoot: urnDetails.rawRoot }
    : null;
  return readRenewSectionDocuments(shape, quickView, config) as UrnDocumentRecordLike[];
}

export function buildRenewProcessBundles(
  urnDetails: AdminRenewUrnDetailsResult | null,
  quickView: Record<string, unknown> | null
): RenewProcessBundles {
  const qv = quickView ?? {};
  const sources = collectDetailSources(urnDetails, qv);

  const processManufacturingCandidates: Array<Record<string, unknown>> = [];
  let processWasteManagement: Record<string, unknown> | null = null;
  const processManufacturingDocs: UrnDocumentRecordLike[] = [];
  const processManufacturingUnits: ManufacturingUnitLike[] = [];
  const processWasteManagementDocs: UrnDocumentRecordLike[] = [];
  const processWasteManagementUnits: ManufacturingUnitLike[] = [];

  let mpUnitsFromDetails = false;
  let wmUnitsFromDetails = false;

  for (const source of sources) {
    const mfg = toRecord(source.process_manufacturing);
    if (mfg) processManufacturingCandidates.push(mfg);
    if (!processWasteManagement) {
      processWasteManagement = toRecord(source.process_waste_management);
    }
    pushArray(processManufacturingDocs, source.process_manufacturing_documents);
    if (!mpUnitsFromDetails) {
      const mpRows = readMpManufacturingUnitsFromSource(source);
      if (mpRows.length > 0) {
        pushArray(processManufacturingUnits, mpRows);
        mpUnitsFromDetails = true;
      }
    }
    pushArray(processWasteManagementDocs, source.process_waste_management_documents);
    if (!wmUnitsFromDetails) {
      const wmRows = readWmManufacturingUnitsFromSource(source);
      if (wmRows.length > 0) {
        pushArray(processWasteManagementUnits, wmRows);
        wmUnitsFromDetails = true;
      }
    }
    pushArray(processManufacturingDocs, source.all_renew_product_documents);
    pushArray(processWasteManagementDocs, source.all_renew_product_documents);
  }

  const qvMp = qv.manufacturingUnits ?? qv.manufacturingUnitsSummary;
  const qvWm = qv.wasteManagementUnits ?? qv.wasteManagementUnitsSummary;
  if (!mpUnitsFromDetails) {
    pushArray(processManufacturingUnits, qvMp);
  }
  if (!wmUnitsFromDetails) {
    pushArray(processWasteManagementUnits, qvWm);
  }

  const mfgDocsFromSection = docsFromRenewSection(urnDetails, qv, {
    documentFormIncludes: "process_manufacturing",
    rowDocKeys: ["process_manufacturing_documents"],
  });
  const wmDocsFromSection = docsFromRenewSection(urnDetails, qv, {
    documentFormIncludes: "process_waste_management",
    documentFormAliases: ["process_waste_management", "process_waste", "waste_management"],
    rowDocKeys: ["process_waste_management_documents"],
  });

  return {
    processManufacturing: pickLatestProcessManufacturing(
      processManufacturingCandidates as Parameters<typeof pickLatestProcessManufacturing>[0]
    ) as Record<string, unknown> | null,
    processManufacturingDocs: dedupeManufacturingDocuments([
      ...processManufacturingDocs,
      ...mfgDocsFromSection,
    ]),
    processManufacturingUnits: dedupeManufacturingUnits(processManufacturingUnits),
    processWasteManagement,
    processWasteManagementDocs: dedupeUrnDocumentRecords([
      ...processWasteManagementDocs,
      ...wmDocsFromSection,
    ]),
    processWasteManagementUnits: dedupeManufacturingUnits(processWasteManagementUnits),
  };
}
