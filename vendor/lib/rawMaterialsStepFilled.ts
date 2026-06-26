import { anyProductReferenceRowFilled } from './formPartialFieldFilled';
import {
  FORM_AT_LEAST_ONE_FIELD_MESSAGE,
  normalizeVendorEmptyFormApiMessage,
} from './formAtLeastOneFieldMessage';
import { isRawMaterialsDocumentAllowed } from './rawMaterialsDocumentUpload';
import {
  contentUnitRowHasAnyField,
  hasNumericEntry,
  isRawMaterialsYearSelected,
} from './rawMaterialsContentUnitsSubmit';
import {
  formaldehydeProductRowsFromUrn,
  formaldehydeTestReportDocsFromUrn,
} from './rawMaterialsFormaldehydeSubmit';
import {
  extractHazardousDetailsFromUrn,
  hasHazardousSubstancesActionableSubmit,
  hazardousProductRowsFromUrnForDisplay,
  hazardousRowsFromFormTable,
  hazardousTestReportDocsFromUrn,
} from './rawMaterialsHazardousSubmit';
import {
  hasProhibitedSolventsStepActionableSubmit,
  prohibitedSolventsFormDiffersFromPersisted,
} from './rawMaterialsProhibitedSolventsSubmit';
import {
  alternativeRawMaterialsFormMatchesPersisted,
  hasAlternativeRawMaterialsActionableSubmit,
} from './rawMaterialsUtilizationSubmit';

export const RAW_MATERIALS_AT_LEAST_ONE_FIELD_MESSAGE = FORM_AT_LEAST_ONE_FIELD_MESSAGE;

export function normalizeRawMaterialsApiErrorMessage(message: unknown): string {
  const text = String(message ?? '').trim();
  if (!text) return 'Failed to save Raw Materials';
  if (/already submitted|edit before resubmitting|duplicate submission/i.test(text)) {
    return 'Save again after changing a field, or use Save & Next when data is unchanged to continue.';
  }
  return normalizeVendorEmptyFormApiMessage(text, text);
}

function hasText(value: unknown): boolean {
  return String(value ?? '').trim().length > 0;
}

function anyContentUnitRowFilled(
  rows: Array<{
    unitName?: string;
    year?: string | number;
    unit1?: string | number;
    unit2?: string | number;
    yeardata1?: string | number;
    yeardata2?: string | number;
  }>
): boolean {
  return rows.some((row) => contentUnitRowHasAnyField(row as Parameters<typeof contentUnitRowHasAnyField>[0]));
}

function anyAdditivesUnitRowFilled(
  rows: Array<Record<string, string | number | undefined>>
): boolean {
  return rows.some((row) =>
    Object.entries(row).some(([key, value]) => {
      if (key === 'id' || key === 'rawMaterialsRecycledContentId') return false;
      return hasText(value);
    })
  );
}

function anyQuarryingUnitFilled(
  units: Array<{
    location?: string;
    enhancementOfMinesLife?: string;
    topsoilConservation?: string;
    waterTableManagement?: string;
    restorationOfSpentMines?: string;
    greenBeltDevelopmentAndBioDiversity?: string;
  }>
): boolean {
  return units.some(
    (unit) =>
      hasText(unit.location) ||
      hasText(unit.enhancementOfMinesLife) ||
      hasText(unit.topsoilConservation) ||
      hasText(unit.waterTableManagement) ||
      hasText(unit.restorationOfSpentMines) ||
      hasText(unit.greenBeltDevelopmentAndBioDiversity)
  );
}

function anyHazardousProductFromUrnFilled(urnData: unknown): boolean {
  const products = (urnData as { raw_materials_hazardous_products?: unknown[] })
    ?.raw_materials_hazardous_products;
  if (!Array.isArray(products) || products.length === 0) return false;
  return products.some(
    (p: { productsName?: string; productsTestReport?: string; productsTestReportFileName?: string }) =>
      hasText(p?.productsName) ||
      hasText(p?.productsTestReport) ||
      hasText(p?.productsTestReportFileName)
  );
}

function docsFromUrn(urnData: unknown, keys: string[]): unknown[] {
  if (!urnData || typeof urnData !== 'object') return [];
  const record = urnData as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (value == null) continue;
    if (Array.isArray(value)) {
      if (value.length > 0) return value;
      continue;
    }
    if (typeof value === 'object') return [value];
  }
  return [];
}

function isMeaningfulUrnDocument(doc: unknown): boolean {
  if (!doc || typeof doc !== 'object') return false;
  const record = doc as Record<string, unknown>;
  return (
    hasText(record.documentOriginalName) ||
    hasText(record.originalName) ||
    hasText(record.documentName) ||
    hasText(record.name) ||
    hasText(record.documentLink) ||
    hasText(record.document_link) ||
    hasText(record.link)
  );
}

/** Saved upload rows with a real file name or link (ignores empty `{}` placeholders). */
function meaningfulDocsFromUrn(urnData: unknown, keys: string[]): unknown[] {
  return docsFromUrn(urnData, keys).filter(isMeaningfulUrnDocument);
}

function meaningfulSupportingDocsFromUrn(urnData: unknown, keys: string[]): unknown[] {
  return supportingDocsFromUrn(urnData, keys).filter(isMeaningfulUrnDocument);
}

function contentUnitsHaveMeaningfulPersistedData(
  urnData: unknown,
  unitKeys: string[],
  supportingDocKeys: string[],
): boolean {
  if (meaningfulSupportingDocsFromUrn(urnData, supportingDocKeys).length > 0) return true;
  return contentUnitsFromApi(urnData, unitKeys).some((row) => apiContentUnitRowIsMeaningful(row));
}

/** API default rows often ship with `yeardata1: 0` — do not treat that alone as a completed save. */
function apiContentUnitRowIsMeaningful(row: {
  unitName?: string;
  year?: string | number;
  yeardata1?: number | string;
  yeardata2?: number | string;
}): boolean {
  const yearData1 = Number(row.yeardata1);
  const yearData2 = Number(row.yeardata2);
  return (
    hasText(row.unitName) ||
    isRawMaterialsYearSelected(row.year) ||
    (hasNumericEntry(row.yeardata1) && Number.isFinite(yearData1) && yearData1 !== 0) ||
    (hasNumericEntry(row.yeardata2) && Number.isFinite(yearData2) && yearData2 !== 0)
  );
}

function quarryingUnitsFromApi(urnData: unknown): Array<{
  location?: string;
  enhancementOfMinesLife?: string;
  topsoilConservation?: string;
  waterTableManagement?: string;
  restorationOfSpentMines?: string;
  greenBeltDevelopmentAndBioDiversity?: string;
}> {
  for (const key of ['raw_materials_reduce_enviromental', 'raw_materials_reduce_environmental']) {
    const value = (urnData as Record<string, unknown>)?.[key];
    if (!Array.isArray(value) || value.length === 0) continue;
    return value.map((item: Record<string, unknown>) => ({
      location: String(item.location ?? ''),
      enhancementOfMinesLife: String(item.enhancementOfMinesLife ?? ''),
      topsoilConservation: String(item.topsoilConservation ?? ''),
      waterTableManagement: String(item.waterTableManagement ?? ''),
      restorationOfSpentMines: String(item.restorationOfSpentMines ?? ''),
      greenBeltDevelopmentAndBioDiversity: String(item.greenBeltDevelopmentAndBioDiversity ?? ''),
    }));
  }
  return [];
}

function quarryingHasMeaningfulPersistedData(urnData: unknown): boolean {
  if (
    meaningfulSupportingDocsFromUrn(urnData, [
      'raw_materials_reduce_enviromental_documents',
      'raw_materials_reduce_environmental_documents',
    ]).length > 0
  ) {
    return true;
  }
  return anyQuarryingUnitFilled(quarryingUnitsFromApi(urnData));
}

function utilizationRecordFromUrn(urnData: unknown): Record<string, unknown> | null {
  const record = urnData as Record<string, unknown>;
  const raw = record?.raw_materials_utilization ?? record?.raw_materials_alternative_raw_materials;
  if (!raw) return null;
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row || typeof row !== 'object') return null;
  return row as Record<string, unknown>;
}

function alternativeRawMaterialsHasMeaningfulPersistedData(urnData: unknown): boolean {
  const api = utilizationRecordFromUrn(urnData);
  if (api && hasText(api.details)) return true;
  if (
    meaningfulSupportingDocsFromUrn(urnData, [
      'raw_materials_utilization_documents',
      'raw_materials_alternative_raw_materials_documents',
    ]).length > 0
  ) {
    return true;
  }
  return contentUnitsFromApi(urnData, [
    'raw_materials_utilization_manufacturing_units',
    'raw_materials_alternative_raw_materials_manufacturing_units',
  ]).some((row) => apiContentUnitRowIsMeaningful(row));
}

function rawMixOptimizationUnitsFromApi(urnData: unknown): Array<{ unitName: string; year: string | number }> {
  for (const key of [
    'raw_materials_optimization_of_raw_mix',
    'raw_materials_raw_mix_optimization',
  ]) {
    const value = (urnData as Record<string, unknown>)?.[key];
    if (!Array.isArray(value) || value.length === 0) continue;
    if (Array.isArray((value[0] as Record<string, unknown>)?.units)) {
      const mergedUnits = value.flatMap((item: Record<string, unknown>) =>
        Array.isArray(item.units) ? item.units : []
      );
      return mergedUnits.map((row: Record<string, unknown>) => ({
        unitName: String(row.unitName ?? ''),
        year: row.year ?? '',
      }));
    }
    return value.map((row: Record<string, unknown>) => ({
      unitName: String(row.unitName ?? ''),
      year: row.year ?? '',
    }));
  }
  return [];
}

function rawMixOptimizationHasMeaningfulPersistedData(urnData: unknown): boolean {
  if (
    meaningfulSupportingDocsFromUrn(urnData, [
      'raw_materials_optimization_of_raw_mix_documents',
      'raw_materials_raw_mix_optimization_documents',
    ]).length > 0
  ) {
    return true;
  }
  return rawMixOptimizationUnitsFromApi(urnData).some((unit) =>
    contentUnitRowHasAnyField(unit as Parameters<typeof contentUnitRowHasAnyField>[0])
  );
}

function additivesUnitsFromApi(urnData: unknown): Array<Record<string, string | number | undefined>> {
  const value = (urnData as Record<string, unknown>)?.raw_materials_additives;
  if (!Array.isArray(value) || value.length === 0) return [];
  if (Array.isArray((value[0] as Record<string, unknown>)?.units)) {
    return value.flatMap((item: Record<string, unknown>) =>
      Array.isArray(item.units) ? (item.units as Array<Record<string, string | number | undefined>>) : []
    );
  }
  return value as Array<Record<string, string | number | undefined>>;
}

function additivesHasMeaningfulPersistedData(urnData: unknown): boolean {
  if (meaningfulSupportingDocsFromUrn(urnData, ['raw_materials_additives_documents']).length > 0) {
    return true;
  }
  return anyAdditivesUnitRowFilled(additivesUnitsFromApi(urnData));
}

function utilizationRmcRecordFromUrn(urnData: unknown): Record<string, unknown> | null {
  const raw =
    (urnData as Record<string, unknown>)?.raw_materials_utilization_rmc ||
    (urnData as Record<string, unknown>)?.raw_materials_rmc_alternative_raw_materials;
  if (!raw) return null;
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row || typeof row !== 'object') return null;
  return row as Record<string, unknown>;
}

function utilizationRmcHasMeaningfulPersistedData(urnData: unknown): boolean {
  if (
    meaningfulSupportingDocsFromUrn(urnData, [
      'raw_materials_utilization_rmc_documents',
      'raw_materials_rmc_alternative_raw_materials_documents',
    ]).length > 0
  ) {
    return true;
  }
  const api = utilizationRmcRecordFromUrn(urnData);
  if (!api) return false;
  return Object.entries(api).some(([key, value]) => {
    if (key === '_id' || key.endsWith('Id') || key.endsWith('_id')) return false;
    if (typeof value === 'number') return Number.isFinite(value) && value !== 0;
    return hasText(value);
  });
}

function formaldehydeHasMeaningfulPersistedData(urnData: unknown): boolean {
  if (
    productReferenceRowsFromApi(urnData, [
      'raw_materials_elimination_of_formaldehyde',
      'raw_materials_formaldehyde_elimination',
    ]).length > 0
  ) {
    return true;
  }
  return formaldehydeTestReportDocsFromUrn(urnData).some(isMeaningfulUrnDocument);
}

/** API may return green supply as an object or single-element array (vendor hydrate uses both). */
function greenSupplyRecordFromUrn(urnData: unknown): Record<string, unknown> | null {
  if (!urnData || typeof urnData !== 'object') return null;
  const record = urnData as Record<string, unknown>;
  const raw = record.raw_materials_green_supply ?? record.raw_materials_green_suply;
  if (!raw) return null;
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row || typeof row !== 'object') return null;
  return row as Record<string, unknown>;
}

/** Supporting-document rows shown in upload tables (matches vendor UI filter). */
function supportingDocsFromUrn(urnData: unknown, keys: string[]): unknown[] {
  return docsFromUrn(urnData, keys).filter((doc) => {
    if (!doc || typeof doc !== 'object') return false;
    const subsection = String(
      (doc as { documentFormSubsection?: string }).documentFormSubsection ?? ''
    )
      .trim()
      .toLowerCase();
    return !subsection || subsection === 'supporting_documents';
  });
}

function greenSupplyHasMeaningfulPersistedData(urnData: unknown): boolean {
  const api = greenSupplyRecordFromUrn(urnData);
  if (api && (hasText(api.awarenessAndEducation) || hasText(api.measuresImplemented))) {
    return true;
  }
  return (
    supportingDocsFromUrn(urnData, [
      'raw_materials_green_supply_documents',
      'raw_materials_green_suply_documents',
    ]).length > 0
  );
}

/** API may return flame retardants as an object or single-element array. */
function prohibitedFlameRecordFromUrn(urnData: unknown): Record<string, unknown> | null {
  if (!urnData || typeof urnData !== 'object') return null;
  const record = urnData as Record<string, unknown>;
  const raw =
    record.raw_materials_elimination_of_prohibited_flame ??
    record.raw_materials_elimination_of_prohibited_flame_retardants;
  if (!raw) return null;
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row || typeof row !== 'object') return null;
  return row as Record<string, unknown>;
}

function prohibitedFlameMeasuresFromRecord(record: Record<string, unknown>): string {
  return String(record.measuresImplemented ?? record.measures_implemented ?? '').trim();
}

/** Supporting documents mark the step saved when vendor uploaded via Save & Next. */
function prohibitedFlameHasMeaningfulPersistedData(urnData: unknown): boolean {
  if (
    meaningfulSupportingDocsFromUrn(urnData, [
      'raw_materials_elimination_of_prohibited_flame_documents',
      'raw_materials_elimination_of_prohibited_flame_retardants_documents',
    ]).length > 0
  ) {
    return true;
  }
  const api = prohibitedFlameRecordFromUrn(urnData);
  return Boolean(api && hasText(prohibitedFlameMeasuresFromRecord(api)));
}

function prohibitedSolventsRecordFromUrn(urnData: unknown): Record<string, unknown> | null {
  if (!urnData || typeof urnData !== 'object') return null;
  const raw = (urnData as Record<string, unknown>).raw_materials_elimination_of_prohibited_flame_solvents;
  if (!raw) return null;
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row || typeof row !== 'object') return null;
  return row as Record<string, unknown>;
}

function anyProhibitedSolventsProductFromUrnFilled(urnData: unknown): boolean {
  const products = (urnData as { raw_materials_elimination_of_prohibited_flame_solvents_products?: unknown[] })
    ?.raw_materials_elimination_of_prohibited_flame_solvents_products;
  if (!Array.isArray(products) || products.length === 0) return false;
  return products.some(
    (p: { productsName?: string; productsTestReport?: string; productsTestReportFileName?: string }) =>
      hasText(p?.productsName) ||
      hasText(p?.productsTestReport) ||
      hasText(p?.productsTestReportFileName),
  );
}

/** Supporting documents, details text, or product rows mark the step saved. */
function prohibitedSolventsHasMeaningfulPersistedData(urnData: unknown): boolean {
  if (
    meaningfulSupportingDocsFromUrn(urnData, [
      'raw_materials_elimination_of_prohibited_flame_solvents_documents',
    ]).length > 0
  ) {
    return true;
  }
  const api = prohibitedSolventsRecordFromUrn(urnData);
  if (api && hasText(api.details)) return true;
  return anyProhibitedSolventsProductFromUrnFilled(urnData);
}

function contentUnitsUnchangedForResave(
  ctx: RawMaterialsStepFilledContext,
  units: RawMaterialsStepFilledContext['recycledUnits'],
  supportingDocKeys: string[],
  apiUnitKeys: string[]
): boolean {
  const apiUnits = contentUnitsFromApi(ctx.urnData, apiUnitKeys);
  const apiHasUnits = apiUnits.some((row) => contentUnitRowHasMeaningfulPersistedData(row));
  const hasSavedDocs = supportingDocsFromUrn(ctx.urnData, supportingDocKeys).length > 0;
  if (hasSavedDocs && !apiHasUnits) return true;

  const formHasMeaningfulUnits = units.some((row) => contentUnitRowHasMeaningfulPersistedData(row));
  if (!formHasMeaningfulUnits && apiHasUnits) return false;

  return normalizeContentUnitsForCompare(units) === normalizeContentUnitsForCompare(apiUnits);
}

export type RawMaterialsStepUnlockOptions = {
  activeStepIndex?: number;
  stepIndex?: number;
};

/** Saved step still counts for unlock/advance only when mandatory data was not cleared in the form. */
export function isRawMaterialsStepCompleteForUnlock(
  stepId: string,
  urnData: unknown,
  ctx?: RawMaterialsStepFilledContext,
  clientPersistedStepIds?: ReadonlySet<string>,
  unlockOptions?: RawMaterialsStepUnlockOptions,
): boolean {
  const serverSaved = hasPersistedRawMaterialsStepData(stepId, urnData);
  const clientMarked = clientPersistedStepIds?.has(stepId) ?? false;
  const wasSaved = serverSaved || clientMarked;
  if (!wasSaved) return false;
  if (!ctx) return true;

  const isActiveStep =
    unlockOptions?.activeStepIndex != null &&
    unlockOptions?.stepIndex != null &&
    unlockOptions.activeStepIndex === unlockOptions.stepIndex;

  if (!isActiveStep) return true;

  if (hasRawMaterialsStepActionableSubmit(stepId, ctx)) return true;
  if (isRawMaterialsStepUnchangedForResave(stepId, ctx)) return true;
  return false;
}

export type RawMaterialsStepAccessOptions = {
  clientPersistedStepIds?: ReadonlySet<string>;
  draftCtx?: RawMaterialsStepFilledContext;
  activeStepIndex?: number;
  /** Step indices the vendor has opened — keeps revisiting possible after refresh. */
  visitedStepIndices?: ReadonlySet<number>;
};

function maxVisitedRawMaterialsStepIndex(visitedStepIndices?: ReadonlySet<number>): number {
  if (!visitedStepIndices?.size) return 0;
  let max = 0;
  for (const idx of visitedStepIndices) {
    if (idx > max) max = idx;
  }
  return max;
}

export type RawMaterialsStepFilledContext = {
  urnData: unknown;
  hazardousRows: Array<{ productName: string; testReportReference: string }>;
  hazardousFiles: File[];
  hazardousDetails: string;
  recycledUnits: Array<{
    unitName: string;
    year: string | number;
    unit1: number;
    yeardata1: number | string;
    unit2: number;
    yeardata2: number | string;
  }>;
  recycledSupportingFiles: File[];
  regionalUnits: RawMaterialsStepFilledContext['recycledUnits'];
  regionalSupportingFiles: File[];
  rapidlyRenewableUnits: RawMaterialsStepFilledContext['recycledUnits'];
  rapidlyRenewableSupportingFiles: File[];
  recoveryUnits: RawMaterialsStepFilledContext['recycledUnits'];
  recoverySupportingFiles: File[];
  greenSupplyAwarenessAndEducation: string;
  greenSupplyMeasuresImplemented: string;
  greenSupplySupportingFiles: File[];
  formaldehydeRows: Array<{ productName: string; testReportReference: string }>;
  formaldehydeFiles: File[];
  ozoneGwpSupportingFiles: File[];
  prohibitedFlameMeasuresImplemented: string;
  prohibitedFlameSupportingFiles: File[];
  prohibitedSolventsDetails: string;
  prohibitedSolventsRows: Array<{ productName: string; testReportReference: string }>;
  prohibitedSolventsSupportingFiles: File[];
  quarryingUnits: Array<{
    location: string;
    enhancementOfMinesLife: string;
    topsoilConservation: string;
    waterTableManagement: string;
    restorationOfSpentMines: string;
    greenBeltDevelopmentAndBioDiversity: string;
  }>;
  quarryingSupportingFiles: File[];
  alternativeRawMaterialsDetails: string;
  alternativeRawMaterialUnits: Array<{ unitName: string; year: string }>;
  alternativeRawMaterialsSupportingFiles: File[];
  rawMixOptimizationUnits: Array<{ unitName: string; year: string }>;
  rawMixOptimizationSupportingFiles: File[];
  additivesUnits: Array<Record<string, string | number | undefined>>;
  additivesSupportingFiles: File[];
  utilizationRmcValues: Record<string, string>;
  utilizationRmcSupportingFiles: File[];
};

export function getRawMaterialsStepUploadFiles(
  stepId: string,
  ctx: RawMaterialsStepFilledContext
): File[] {
  switch (stepId) {
    case 'hazardous-substances':
      return ctx.hazardousFiles;
    case 'recycled-content':
      return ctx.recycledSupportingFiles;
    case 'regional-materials':
      return ctx.regionalSupportingFiles;
    case 'rapidly-renewable-materials':
      return ctx.rapidlyRenewableSupportingFiles;
    case 'green-supply-chain-management':
      return ctx.greenSupplySupportingFiles;
    case 'formaldehyde-elimination':
      return ctx.formaldehydeFiles;
    case 'solar-recovery':
      return ctx.recoverySupportingFiles;
    case 'ozone-gwp-elimination':
      return ctx.ozoneGwpSupportingFiles;
    case 'flame-retardants-elimination':
      return ctx.prohibitedFlameSupportingFiles;
    case 'prohibited-solvents-elimination':
      return ctx.prohibitedSolventsSupportingFiles;
    case 'quarrying-impact-reduction':
      return ctx.quarryingSupportingFiles;
    case 'alternative-raw-materials':
      return ctx.alternativeRawMaterialsSupportingFiles;
    case 'raw-mix-optimization':
      return ctx.rawMixOptimizationSupportingFiles;
    case 'additives':
      return ctx.additivesSupportingFiles;
    case 'rmc-alternative-materials':
      return ctx.utilizationRmcSupportingFiles;
    default:
      return [];
  }
}

export function filterRawMaterialsStepUploadFiles(
  stepId: string,
  ctx: RawMaterialsStepFilledContext
): File[] {
  return getRawMaterialsStepUploadFiles(stepId, ctx).filter(isRawMaterialsDocumentAllowed);
}

export function hasPersistedRawMaterialsStepData(
  stepId: string,
  urnData: unknown,
  clientPersistedStepIds?: ReadonlySet<string>,
): boolean {
  if (clientPersistedStepIds?.has(stepId)) return true;

  switch (stepId) {
    case 'hazardous-substances':
      return (
        hazardousTestReportDocsFromUrn(urnData).length > 0 ||
        anyHazardousProductFromUrnFilled(urnData) ||
        hasText(extractHazardousDetailsFromUrn(urnData))
      );
    case 'recycled-content':
      return contentUnitsHaveMeaningfulPersistedData(urnData, ['raw_materials_recycled_content'], [
        'raw_materials_recycled_content_documents',
      ]);
    case 'regional-materials':
      return contentUnitsHaveMeaningfulPersistedData(urnData, ['raw_materials_regional_materials'], [
        'raw_materials_regional_materials_documents',
      ]);
    case 'rapidly-renewable-materials':
      return contentUnitsHaveMeaningfulPersistedData(
        urnData,
        ['raw_materials_rapidly_renewable_materials', 'raw_materials_rapdly_renewable_materials'],
        [
          'raw_materials_rapidly_renewable_materials_documents',
          'raw_materials_rapdly_renewable_materials_documents',
        ],
      );
    case 'green-supply-chain-management':
      return greenSupplyHasMeaningfulPersistedData(urnData);
    case 'formaldehyde-elimination':
      return formaldehydeHasMeaningfulPersistedData(urnData);
    case 'solar-recovery':
      return contentUnitsHaveMeaningfulPersistedData(
        urnData,
        ['raw_materials_recovery', 'raw_materials_recovery_broken_solar'],
        ['raw_materials_recovery_documents', 'raw_materials_recovery_broken_solar_documents'],
      );
    case 'ozone-gwp-elimination':
      return (
        meaningfulDocsFromUrn(urnData, [
          'raw_materials_elimination_of_ozone_depleting_global_warming_substances_documents',
          'raw_materials_elimination_of_ozone_depleting_and_global_warming_substances_documents',
        ]).length > 0
      );
    case 'flame-retardants-elimination':
      return prohibitedFlameHasMeaningfulPersistedData(urnData);
    case 'prohibited-solvents-elimination':
      return prohibitedSolventsHasMeaningfulPersistedData(urnData);
    case 'quarrying-impact-reduction':
      return quarryingHasMeaningfulPersistedData(urnData);
    case 'alternative-raw-materials':
      return alternativeRawMaterialsHasMeaningfulPersistedData(urnData);
    case 'raw-mix-optimization':
      return rawMixOptimizationHasMeaningfulPersistedData(urnData);
    case 'additives':
      return additivesHasMeaningfulPersistedData(urnData);
    case 'rmc-alternative-materials':
      return utilizationRmcHasMeaningfulPersistedData(urnData);
    default:
      return false;
  }
}

function contentUnitRowHasMeaningfulPersistedData(
  row: RawMaterialsStepFilledContext['recycledUnits'][number],
): boolean {
  return (
    hasText(row.unitName) ||
    isRawMaterialsYearSelected(row.year) ||
    hasNumericEntry(row.yeardata1) ||
    hasNumericEntry(row.yeardata2)
  );
}

function contentUnitsPersistedOnUrn(
  urnData: unknown,
  dataKeys: string[],
  docKeys: string[],
): boolean {
  if (supportingDocsFromUrn(urnData, docKeys).length > 0) return true;
  return contentUnitsFromApi(urnData, dataKeys).some((row) => contentUnitRowHasMeaningfulPersistedData(row));
}

/** Highest step index the vendor may open (step 0 always; step N requires steps 0..N-1 saved). */
export function getMaxAccessibleRawMaterialsStepIndex(
  forms: ReadonlyArray<{ id: string }>,
  urnData: unknown,
  options?: RawMaterialsStepAccessOptions,
): number {
  if (forms.length === 0) return 0;
  const { clientPersistedStepIds, visitedStepIndices } = options ?? {};
  let savedMax = 0;
  for (let i = 1; i < forms.length; i++) {
    const prevId = forms[i - 1]?.id;
    if (!prevId || !hasPersistedRawMaterialsStepData(prevId, urnData, clientPersistedStepIds)) {
      break;
    }
    savedMax = i;
  }
  const visitedMax = maxVisitedRawMaterialsStepIndex(visitedStepIndices);
  return Math.min(Math.max(savedMax, visitedMax), forms.length - 1);
}

export function getPreferredRawMaterialsStepIndex(
  forms: ReadonlyArray<{ id: string }>,
  urnData: unknown,
  options?: RawMaterialsStepAccessOptions,
): number {
  if (forms.length === 0) return 0;
  const max = getMaxAccessibleRawMaterialsStepIndex(forms, urnData, options);
  const { clientPersistedStepIds } = options ?? {};
  for (let i = 0; i <= max; i++) {
    const stepId = forms[i]?.id;
    if (stepId && !hasPersistedRawMaterialsStepData(stepId, urnData, clientPersistedStepIds)) {
      return i;
    }
  }
  return max;
}

export function canAccessRawMaterialsStepIndex(
  stepIndex: number,
  forms: ReadonlyArray<{ id: string }>,
  urnData: unknown,
  options?: RawMaterialsStepAccessOptions,
): boolean {
  if (stepIndex < 0 || stepIndex >= forms.length) return false;
  return stepIndex <= getMaxAccessibleRawMaterialsStepIndex(forms, urnData, options);
}

/** True when Save & Next would send new text, rows, or files for this step (not persisted-only). */
export function hasRawMaterialsStepActionableSubmit(
  stepId: string,
  ctx: RawMaterialsStepFilledContext
): boolean {
  const uploads = filterRawMaterialsStepUploadFiles(stepId, ctx);

  switch (stepId) {
    case 'hazardous-substances':
      return hasHazardousSubstancesActionableSubmit({
        hazardousDetails: ctx.hazardousDetails,
        hazardousRows: ctx.hazardousRows,
        stepUploadFiles: uploads,
      });
    case 'recycled-content':
      return anyContentUnitRowFilled(ctx.recycledUnits) || uploads.length > 0;
    case 'regional-materials':
      return anyContentUnitRowFilled(ctx.regionalUnits) || uploads.length > 0;
    case 'rapidly-renewable-materials':
      return anyContentUnitRowFilled(ctx.rapidlyRenewableUnits) || uploads.length > 0;
    case 'green-supply-chain-management':
      return (
        hasText(ctx.greenSupplyAwarenessAndEducation) ||
        hasText(ctx.greenSupplyMeasuresImplemented) ||
        uploads.length > 0
      );
    case 'formaldehyde-elimination':
      return anyProductReferenceRowFilled(ctx.formaldehydeRows) || uploads.length > 0;
    case 'solar-recovery':
      return anyContentUnitRowFilled(ctx.recoveryUnits) || uploads.length > 0;
    case 'ozone-gwp-elimination':
      return uploads.length > 0;
    case 'flame-retardants-elimination':
      return hasText(ctx.prohibitedFlameMeasuresImplemented) || uploads.length > 0;
    case 'prohibited-solvents-elimination':
      if (
        hasProhibitedSolventsStepActionableSubmit({
          details: ctx.prohibitedSolventsDetails,
          rows: ctx.prohibitedSolventsRows,
          uploadCount: uploads.length,
        })
      ) {
        return true;
      }
      return prohibitedSolventsFormDiffersFromPersisted(
        ctx.urnData,
        ctx.prohibitedSolventsDetails,
        ctx.prohibitedSolventsRows,
      );
    case 'quarrying-impact-reduction':
      return anyQuarryingUnitFilled(ctx.quarryingUnits) || uploads.length > 0;
    case 'alternative-raw-materials':
      return hasAlternativeRawMaterialsActionableSubmit({
        details: ctx.alternativeRawMaterialsDetails,
        units: ctx.alternativeRawMaterialUnits,
        uploadCount: uploads.length,
        urnData: ctx.urnData,
      });
    case 'raw-mix-optimization':
      return (
        ctx.rawMixOptimizationUnits.some((u) =>
          contentUnitRowHasAnyField(u as Parameters<typeof contentUnitRowHasAnyField>[0])
        ) ||
        uploads.length > 0
      );
    case 'additives':
      return anyAdditivesUnitRowFilled(ctx.additivesUnits) || uploads.length > 0;
    case 'rmc-alternative-materials':
      return Object.values(ctx.utilizationRmcValues).some((v) => hasText(v)) || uploads.length > 0;
    default:
      return false;
  }
}

function productReferenceRowsFromApi(
  urnData: unknown,
  keys: string[]
): Array<{ productName: string; testReportReference: string }> {
  for (const key of keys) {
    const value = (urnData as Record<string, unknown>)?.[key];
    if (!Array.isArray(value)) continue;
    const rows = value
      .map((item: { productsName?: string; productsTestReport?: string; productsTestReportFileName?: string }) => ({
        productName: String(item?.productsName ?? '').trim(),
        testReportReference: String(
          item?.productsTestReport ?? item?.productsTestReportFileName ?? ''
        ).trim(),
      }))
      .filter((row) => row.productName || row.testReportReference);
    if (rows.length > 0) return rows;
  }
  return [];
}

function mapContentUnitApiRow(row: Record<string, unknown>): RawMaterialsStepFilledContext['recycledUnits'][number] {
  return {
    unitName: String(row?.unitName ?? '').trim(),
    year: Number(row?.year ?? 0),
    unit1: Number(row?.unit1 ?? 0),
    yeardata1: Number(row?.yeardata1 ?? 0),
    unit2: Number(row?.unit2 ?? 0),
    yeardata2: Number(row?.yeardata2 ?? 0),
  };
}

function contentUnitsFromApi(
  urnData: unknown,
  keys: string[]
): RawMaterialsStepFilledContext['recycledUnits'] {
  for (const key of keys) {
    const value = (urnData as Record<string, unknown>)?.[key];
    if (!Array.isArray(value) || value.length === 0) continue;

    const nestedUnits = value.flatMap((item) => {
      if (!item || typeof item !== 'object') return [];
      const units = (item as { units?: unknown }).units;
      return Array.isArray(units) ? units : [];
    });
    const sourceRows =
      nestedUnits.length > 0
        ? nestedUnits
        : value.filter((item) => item && typeof item === 'object');

    if (sourceRows.length === 0) continue;

    return sourceRows.map((row) => mapContentUnitApiRow(row as Record<string, unknown>));
  }
  return [];
}

function normalizeContentUnitsForCompare(
  rows: RawMaterialsStepFilledContext['recycledUnits']
): string {
  return JSON.stringify(
    rows
      .map((row) => ({
        unitName: String(row.unitName ?? '').trim(),
        year: Number(row.year ?? 0),
        unit1: Number(row.unit1 ?? 0),
        yeardata1: Number(row.yeardata1 ?? 0),
        unit2: Number(row.unit2 ?? 0),
        yeardata2: Number(row.yeardata2 ?? 0),
      }))
      .filter((row) => row.unitName || row.unit1 || row.unit2 || row.yeardata1 || row.yeardata2)
  );
}

function urnProductName(urnData: unknown): string {
  return String((urnData as { product_details?: { productName?: string } })?.product_details?.productName ?? '').trim();
}

/**
 * Form matches saved URN data — safe to advance without POST (repeat save).
 * If the vendor cleared the form but the server still has data, returns false (show empty-form toast).
 */
export function isRawMaterialsStepUnchangedForResave(
  stepId: string,
  ctx: RawMaterialsStepFilledContext
): boolean {
  if (!ctx.urnData || !hasPersistedRawMaterialsStepData(stepId, ctx.urnData)) return false;
  if (filterRawMaterialsStepUploadFiles(stepId, ctx).length > 0) return false;

  switch (stepId) {
    case 'hazardous-substances': {
      const stepUploads = filterRawMaterialsStepUploadFiles('hazardous-substances', ctx);
      const formIsEmpty = !hasHazardousSubstancesActionableSubmit({
        hazardousDetails: ctx.hazardousDetails,
        hazardousRows: ctx.hazardousRows,
        stepUploadFiles: stepUploads,
      });
      const formDetails = ctx.hazardousDetails.trim();
      const apiDetails = extractHazardousDetailsFromUrn(ctx.urnData);
      const formRows = hazardousRowsFromFormTable(ctx.hazardousRows);
      const apiRows = hazardousProductRowsFromUrnForDisplay(ctx.urnData, urnProductName(ctx.urnData));
      if (formIsEmpty && apiRows.length > 0) return false;
      const hasSavedDocs =
        docsFromUrn(ctx.urnData, ['raw_materials_hazardous_products_documents']).length > 0;
      if (hasSavedDocs && formIsEmpty) return true;
      return formDetails === apiDetails && JSON.stringify(formRows) === JSON.stringify(apiRows);
    }
    case 'recycled-content':
      return contentUnitsUnchangedForResave(
        ctx,
        ctx.recycledUnits,
        ['raw_materials_recycled_content_documents'],
        ['raw_materials_recycled_content']
      );
    case 'regional-materials':
      return contentUnitsUnchangedForResave(
        ctx,
        ctx.regionalUnits,
        ['raw_materials_regional_materials_documents'],
        ['raw_materials_regional_materials']
      );
    case 'rapidly-renewable-materials':
      return contentUnitsUnchangedForResave(
        ctx,
        ctx.rapidlyRenewableUnits,
        [
          'raw_materials_rapidly_renewable_materials_documents',
          'raw_materials_rapdly_renewable_materials_documents',
        ],
        [
          'raw_materials_rapidly_renewable_materials',
          'raw_materials_rapdly_renewable_materials',
        ]
      );
    case 'green-supply-chain-management': {
      const api = greenSupplyRecordFromUrn(ctx.urnData);
      const formIsEmpty =
        !hasText(ctx.greenSupplyAwarenessAndEducation) &&
        !hasText(ctx.greenSupplyMeasuresImplemented);
      const hasSavedDocs =
        supportingDocsFromUrn(ctx.urnData, [
          'raw_materials_green_supply_documents',
          'raw_materials_green_suply_documents',
        ]).length > 0;
      if (hasSavedDocs && formIsEmpty) return true;
      if (!api && !hasSavedDocs) return false;
      if (
        formIsEmpty &&
        api &&
        (hasText(api.awarenessAndEducation) || hasText(api.measuresImplemented))
      ) {
        return false;
      }
      return (
        ctx.greenSupplyAwarenessAndEducation.trim() ===
          String(api?.awarenessAndEducation ?? '').trim() &&
        ctx.greenSupplyMeasuresImplemented.trim() === String(api?.measuresImplemented ?? '').trim()
      );
    }
    case 'formaldehyde-elimination': {
      const formRows = hazardousRowsFromFormTable(ctx.formaldehydeRows);
      const formIsEmpty = !anyProductReferenceRowFilled(ctx.formaldehydeRows);
      const apiRows = formaldehydeProductRowsFromUrn(ctx.urnData);
      if (formIsEmpty && apiRows.length > 0) return false;
      const hasSavedDocs =
        supportingDocsFromUrn(ctx.urnData, [
          'raw_materials_elimination_of_formaldehyde_documents',
          'raw_materials_formaldehyde_elimination_documents',
        ]).length > 0;
      if (hasSavedDocs && formIsEmpty) return true;
      return JSON.stringify(formRows) === JSON.stringify(apiRows);
    }
    case 'solar-recovery':
      return contentUnitsUnchangedForResave(
        ctx,
        ctx.recoveryUnits,
        [
          'raw_materials_recovery_documents',
          'raw_materials_recovery_broken_solar_documents',
        ],
        ['raw_materials_recovery', 'raw_materials_recovery_broken_solar']
      );
    case 'ozone-gwp-elimination':
      return (
        meaningfulDocsFromUrn(ctx.urnData, [
          'raw_materials_elimination_of_ozone_depleting_global_warming_substances_documents',
          'raw_materials_elimination_of_ozone_depleting_and_global_warming_substances_documents',
        ]).length > 0
      );
    case 'flame-retardants-elimination': {
      const api = prohibitedFlameRecordFromUrn(ctx.urnData);
      const formIsEmpty = !hasText(ctx.prohibitedFlameMeasuresImplemented);
      if (!api) return false;
      if (formIsEmpty && hasText(prohibitedFlameMeasuresFromRecord(api))) return false;
      return (
        ctx.prohibitedFlameMeasuresImplemented.trim() === prohibitedFlameMeasuresFromRecord(api)
      );
    }
    case 'prohibited-solvents-elimination': {
      const api = prohibitedSolventsRecordFromUrn(ctx.urnData);
      const formRows = hazardousRowsFromFormTable(ctx.prohibitedSolventsRows);
      const formIsEmpty =
        !hasText(ctx.prohibitedSolventsDetails) && !anyProductReferenceRowFilled(ctx.prohibitedSolventsRows);
      const apiRows = productReferenceRowsFromApi(ctx.urnData, [
        'raw_materials_elimination_of_prohibited_flame_solvents_products',
      ]);
      if (formIsEmpty && (hasText(api?.details) || apiRows.length > 0)) return false;
      const hasSavedDocs =
        supportingDocsFromUrn(ctx.urnData, [
          'raw_materials_elimination_of_prohibited_flame_solvents_documents',
          'raw_materials_elimination_of_prohibited_flame_solvents_products_documents',
        ]).length > 0;
      if (hasSavedDocs && formIsEmpty && !hasText(api?.details) && apiRows.length === 0) return true;
      if (!api) return false;
      return (
        ctx.prohibitedSolventsDetails.trim() === String(api.details ?? '').trim() &&
        JSON.stringify(formRows) === JSON.stringify(apiRows)
      );
    }
    case 'quarrying-impact-reduction': {
      const formIsEmpty = !anyQuarryingUnitFilled(ctx.quarryingUnits);
      const apiUnits = (ctx.urnData as { raw_materials_reduce_environmental?: unknown[] })
        ?.raw_materials_reduce_environmental;
      const apiHasUnits =
        Array.isArray(apiUnits) &&
        apiUnits.some((unit) =>
          anyQuarryingUnitFilled([
            unit as {
              location?: string;
              enhancementOfMinesLife?: string;
              topsoilConservation?: string;
              waterTableManagement?: string;
              restorationOfSpentMines?: string;
              greenBeltDevelopmentAndBioDiversity?: string;
            },
          ])
        );
      if (formIsEmpty && apiHasUnits) return false;
      const hasSavedDocs =
        supportingDocsFromUrn(ctx.urnData, [
          'raw_materials_reduce_enviromental_documents',
          'raw_materials_reduce_environmental_documents',
        ]).length > 0;
      return hasSavedDocs && formIsEmpty;
    }
    case 'alternative-raw-materials': {
      const formIsEmpty =
        !hasText(ctx.alternativeRawMaterialsDetails) &&
        !ctx.alternativeRawMaterialUnits.some((u) =>
          contentUnitRowHasAnyField(u as Parameters<typeof contentUnitRowHasAnyField>[0])
        );
      if (formIsEmpty) return false;
      return alternativeRawMaterialsFormMatchesPersisted(
        ctx.urnData,
        ctx.alternativeRawMaterialsDetails,
        ctx.alternativeRawMaterialUnits,
      );
    }
    case 'raw-mix-optimization': {
      const formIsEmpty = !ctx.rawMixOptimizationUnits.some((u) =>
        contentUnitRowHasAnyField(u as Parameters<typeof contentUnitRowHasAnyField>[0])
      );
      const apiHasUnits = contentUnitsFromApi(ctx.urnData, [
        'raw_materials_optimization_of_raw_mix',
        'raw_materials_raw_mix_optimization',
      ]).some((row) => contentUnitRowHasMeaningfulPersistedData(row));
      if (formIsEmpty && apiHasUnits) return false;
      const hasSavedDocs =
        supportingDocsFromUrn(ctx.urnData, [
          'raw_materials_optimization_of_raw_mix_documents',
          'raw_materials_raw_mix_optimization_documents',
        ]).length > 0;
      return hasSavedDocs && formIsEmpty;
    }
    case 'additives': {
      const formIsEmpty = !anyAdditivesUnitRowFilled(ctx.additivesUnits);
      const apiHasUnits = contentUnitsFromApi(ctx.urnData, ['raw_materials_additives']).some((row) =>
        anyAdditivesUnitRowFilled([row as Record<string, string | number | undefined>])
      );
      if (formIsEmpty && apiHasUnits) return false;
      const hasSavedDocs =
        supportingDocsFromUrn(ctx.urnData, ['raw_materials_additives_documents']).length > 0;
      return hasSavedDocs && formIsEmpty;
    }
    case 'rmc-alternative-materials': {
      const formIsEmpty = !Object.values(ctx.utilizationRmcValues).some((v) => hasText(v));
      const api = (ctx.urnData as { raw_materials_utilization_rmc?: Record<string, unknown> })
        ?.raw_materials_utilization_rmc;
      const apiHasValues =
        api != null &&
        Object.values(api).some((value) => hasText(value));
      if (formIsEmpty && apiHasValues) return false;
      const hasSavedDocs =
        supportingDocsFromUrn(ctx.urnData, [
          'raw_materials_utilization_rmc_documents',
          'raw_materials_rmc_alternative_raw_materials_documents',
        ]).length > 0;
      return hasSavedDocs && formIsEmpty;
    }
    default:
      return false;
  }
}

/** @deprecated Use isRawMaterialsStepUnchangedForResave — same behavior after fix. */
export function shouldNoOpAdvanceRawMaterialsStep(
  stepId: string,
  ctx: RawMaterialsStepFilledContext
): boolean {
  return isRawMaterialsStepUnchangedForResave(stepId, ctx);
}

/** True when the vendor entered at least one field, upload, or the step already has saved URN data. */
export function hasAnyRawMaterialsStepFieldFilled(
  stepId: string,
  ctx: RawMaterialsStepFilledContext
): boolean {
  if (ctx.urnData && hasPersistedRawMaterialsStepData(stepId, ctx.urnData)) return true;
  if (filterRawMaterialsStepUploadFiles(stepId, ctx).length > 0) return true;

  switch (stepId) {
    case 'hazardous-substances':
      return hasText(ctx.hazardousDetails) || anyProductReferenceRowFilled(ctx.hazardousRows);
    case 'recycled-content':
      return anyContentUnitRowFilled(ctx.recycledUnits);
    case 'regional-materials':
      return anyContentUnitRowFilled(ctx.regionalUnits);
    case 'rapidly-renewable-materials':
      return anyContentUnitRowFilled(ctx.rapidlyRenewableUnits);
    case 'green-supply-chain-management':
      return (
        hasText(ctx.greenSupplyAwarenessAndEducation) || hasText(ctx.greenSupplyMeasuresImplemented)
      );
    case 'formaldehyde-elimination':
      return anyProductReferenceRowFilled(ctx.formaldehydeRows);
    case 'solar-recovery':
      return anyContentUnitRowFilled(ctx.recoveryUnits);
    case 'ozone-gwp-elimination':
      return false; // file-only step: uploads checked above; persisted docs checked at top
    case 'flame-retardants-elimination':
      return hasText(ctx.prohibitedFlameMeasuresImplemented);
    case 'prohibited-solvents-elimination':
      return (
        hasText(ctx.prohibitedSolventsDetails) ||
        anyProductReferenceRowFilled(ctx.prohibitedSolventsRows)
      );
    case 'quarrying-impact-reduction':
      return anyQuarryingUnitFilled(ctx.quarryingUnits);
    case 'alternative-raw-materials':
      return (
        hasText(ctx.alternativeRawMaterialsDetails) ||
        ctx.alternativeRawMaterialUnits.some((u) =>
          contentUnitRowHasAnyField(u as Parameters<typeof contentUnitRowHasAnyField>[0])
        )
      );
    case 'raw-mix-optimization':
      return ctx.rawMixOptimizationUnits.some((u) =>
        contentUnitRowHasAnyField(u as Parameters<typeof contentUnitRowHasAnyField>[0])
      );
    case 'additives':
      return anyAdditivesUnitRowFilled(ctx.additivesUnits);
    case 'rmc-alternative-materials':
      return Object.values(ctx.utilizationRmcValues).some((v) => hasText(v));
    default:
      return false;
  }
}
