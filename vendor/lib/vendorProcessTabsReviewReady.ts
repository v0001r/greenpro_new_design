/**
 * Vendor may submit for admin review only after every sequential process tab
 * (Product Design → Innovation) has been saved on the server.
 */

export const VENDOR_SEQUENTIAL_PROCESS_TAB_IDS = [
  'product-design',
  'product-performance',
  'raw-materials',
  'manufacturing-process',
  'waste-management',
  'life-cycle-approach',
  'product-stewardship',
  'innovation',
] as const;

export type VendorSequentialProcessTabId = (typeof VENDOR_SEQUENTIAL_PROCESS_TAB_IDS)[number];

export type VendorProcessTabSavedState = Record<VendorSequentialProcessTabId, boolean>;

export function areAllVendorProcessTabsSavedForReview(state: VendorProcessTabSavedState): boolean {
  return VENDOR_SEQUENTIAL_PROCESS_TAB_IDS.every((tabId) => state[tabId]);
}

type UrnLikeForProcessSaved = {
  process_manufacturing?: { processManufacturingStatus?: number } | null;
  process_manufacturing_documents?: unknown[] | null;
  process_mp_manufacturing_units?: unknown[] | null;
  process_waste_management?: {
    processWasteManagementStatus?: number;
    wmImplementationDetails?: string;
  } | null;
  process_waste_management_documents?: unknown[] | null;
  process_wm_manufacturing_units?: unknown[] | null;
  process_life_cycle_approach?: {
    processLifeCycleApproachStatus?: number;
    lifeCycleImplementationDetails?: string;
  } | null;
  process_life_cycle_approach_documents?: unknown[] | null;
  process_product_stewardship?: {
    productStewardshipStatus?: number;
    programmeDetails?: Array<{ programmeDetails?: string; numberOfPrograms?: string | number }>;
    qualityManagementDetails?: string;
    eprImplementedDetails?: string;
    eprGreenPackagingDetails?: string;
  } | null;
  process_product_stewardship_documents?: unknown[] | null;
};

export function isPersistedManufacturingProcessOnUrn(urnData: UrnLikeForProcessSaved | null | undefined): boolean {
  if (!urnData) return false;
  if (Number(urnData.process_manufacturing?.processManufacturingStatus ?? 0) === 1) {
    return true;
  }
  const units = urnData.process_mp_manufacturing_units;
  if (Array.isArray(units) && units.length > 0) return true;
  const docs = urnData.process_manufacturing_documents;
  return Array.isArray(docs) && docs.length > 0;
}

export function isPersistedWasteManagementOnUrn(urnData: UrnLikeForProcessSaved | null | undefined): boolean {
  if (!urnData) return false;
  if (Number(urnData.process_waste_management?.processWasteManagementStatus ?? 0) === 1) {
    return true;
  }
  if (String(urnData.process_waste_management?.wmImplementationDetails ?? '').trim() !== '') {
    return true;
  }
  const units = urnData.process_wm_manufacturing_units;
  if (Array.isArray(units) && units.length > 0) return true;
  const docs = urnData.process_waste_management_documents;
  return Array.isArray(docs) && docs.length > 0;
}

export function isPersistedLifeCycleApproachOnUrn(urnData: UrnLikeForProcessSaved | null | undefined): boolean {
  if (!urnData) return false;
  if (Number(urnData.process_life_cycle_approach?.processLifeCycleApproachStatus ?? 0) === 1) {
    return true;
  }
  if (String(urnData.process_life_cycle_approach?.lifeCycleImplementationDetails ?? '').trim() !== '') {
    return true;
  }
  const docs = urnData.process_life_cycle_approach_documents;
  return Array.isArray(docs) && docs.length > 0;
}

export function isPersistedProductStewardshipOnUrn(urnData: UrnLikeForProcessSaved | null | undefined): boolean {
  if (!urnData) return false;
  if (Number(urnData.process_product_stewardship?.productStewardshipStatus ?? 0) === 1) {
    return true;
  }
  const docs = urnData.process_product_stewardship_documents;
  if (Array.isArray(docs) && docs.length > 0) return true;

  const pps = urnData.process_product_stewardship;
  if (!pps) return false;

  const programmes = pps.programmeDetails;
  if (
    Array.isArray(programmes) &&
    programmes.some(
      (row) =>
        String(row.programmeDetails ?? '').trim() !== '' ||
        String(row.numberOfPrograms ?? '').trim() !== ''
    )
  ) {
    return true;
  }

  return (
    String(pps.qualityManagementDetails ?? '').trim() !== '' ||
    String(pps.eprImplementedDetails ?? '').trim() !== '' ||
    String(pps.eprGreenPackagingDetails ?? '').trim() !== ''
  );
}
