import { FORM_AT_LEAST_ONE_FIELD_MESSAGE } from './formAtLeastOneFieldMessage';
import type { MpOptionalNumber } from './manufacturingProcessUnitModel';
import type { WasteManagementUnitRow } from './wasteManagementProcessUnitModel';

export const WASTE_MANAGEMENT_AT_LEAST_ONE_FIELD_MESSAGE = FORM_AT_LEAST_ONE_FIELD_MESSAGE;

export type WasteManagementFormUnit = Pick<
  WasteManagementUnitRow,
  | 'unitName'
  | 'wmImplementationDetailsWmUnits'
  | 'hazardousWasteYear1'
  | 'hazardousWasteYear2'
  | 'hazardousWasteYear3'
  | 'hazardousWasteProductionYear1'
  | 'hazardousWasteProductionYear2'
  | 'hazardousWasteProductionYear3'
  | 'hazardousWasteQuantityYear1'
  | 'hazardousWasteQuantityYear2'
  | 'hazardousWasteQuantityYear3'
  | 'nonHazardousWasteProductionYear1'
  | 'nonHazardousWasteProductionYear2'
  | 'nonHazardousWasteProductionYear3'
  | 'nonHazardousWasteWaterYear1'
  | 'nonHazardousWasteWaterYear2'
  | 'nonHazardousWasteWaterYear3'
>;

function normalizeProductDocumentIdForVendor(value: unknown): number | null {
  const s = String(value ?? '').trim();
  if (!s) return null;
  const n = Number.parseInt(s, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function getVendorDocumentNumericId(doc: Record<string, unknown> | null | undefined): number | null {
  if (!doc) return null;
  return (
    normalizeProductDocumentIdForVendor(doc.productDocumentId) ??
    normalizeProductDocumentIdForVendor(doc.product_document_id) ??
    normalizeProductDocumentIdForVendor(doc.formPrimaryId) ??
    normalizeProductDocumentIdForVendor(doc.form_primary_id)
  );
}

/** Align with admin WM supporting-doc detection so legacy API rows still list. */
export function isWasteManagementSupportingDocument(
  doc: { documentForm?: string; documentFormSubsection?: string } | null | undefined
): boolean {
  if (!doc) return false;
  const form = String(doc.documentForm ?? '').trim().toLowerCase();
  const sub = String(doc.documentFormSubsection ?? '').trim().toLowerCase();

  if (form && form !== 'process_waste_management') return false;
  if (sub === 'wm_supporting_documents' || sub === 'wm_supporting_document') return true;
  if (form === 'process_waste_management') {
    if (!sub) return true;
    if (sub === 'supporting_documents') return true;
  }
  if (!form && (sub === 'wm_supporting_documents' || sub === 'wm_supporting_document')) return true;
  return false;
}

export function getWasteManagementDocumentsFromUrn(urnData: unknown): Array<{
  documentForm?: string;
  documentFormSubsection?: string;
  productDocumentId?: number;
}> {
  if (!urnData || typeof urnData !== 'object') return [];
  const record = urnData as Record<string, unknown>;
  const maybeDocs = record.process_waste_management_documents ?? [];
  if (!Array.isArray(maybeDocs)) return [];
  return maybeDocs.filter((doc) => isWasteManagementSupportingDocument(doc as { documentForm?: string }));
}

function wmUnitHasAnyFilledField(unit: WasteManagementFormUnit): boolean {
  if (unit.unitName.trim() !== '') return true;
  if (unit.wmImplementationDetailsWmUnits.trim() !== '') return true;
  if (unit.hazardousWasteYear1.trim() || unit.hazardousWasteYear2.trim() || unit.hazardousWasteYear3.trim()) {
    return true;
  }

  const numericFields: MpOptionalNumber[] = [
    unit.hazardousWasteProductionYear1,
    unit.hazardousWasteProductionYear2,
    unit.hazardousWasteProductionYear3,
    unit.hazardousWasteQuantityYear1,
    unit.hazardousWasteQuantityYear2,
    unit.hazardousWasteQuantityYear3,
    unit.nonHazardousWasteProductionYear1,
    unit.nonHazardousWasteProductionYear2,
    unit.nonHazardousWasteProductionYear3,
    unit.nonHazardousWasteWaterYear1,
    unit.nonHazardousWasteWaterYear2,
    unit.nonHazardousWasteWaterYear3,
  ];
  return numericFields.some((value) => value != null && Number.isFinite(Number(value)));
}

/** True when the vendor has entered at least one Waste Management field in the current form. */
export function hasAnyWasteManagementFormFieldFilled(input: {
  wmImplementationDetails?: string;
  wasteManagementUnits: WasteManagementFormUnit[];
  wasteManagementFiles?: File[];
  urnData?: unknown;
  pendingWmProcessDocumentDeleteIds?: number[];
}): boolean {
  if (String(input.wmImplementationDetails ?? '').trim() !== '') return true;
  if ((input.wasteManagementFiles ?? []).length > 0) return true;

  const pendingDeletes = new Set(input.pendingWmProcessDocumentDeleteIds ?? []);
  const wmDocs = getWasteManagementDocumentsFromUrn(input.urnData);
  if (
    wmDocs.some((doc) => {
      const id = getVendorDocumentNumericId(doc as Record<string, unknown>);
      if (id == null) return true;
      return !pendingDeletes.has(id);
    })
  ) {
    return true;
  }

  return (input.wasteManagementUnits ?? []).some(wmUnitHasAnyFilledField);
}
