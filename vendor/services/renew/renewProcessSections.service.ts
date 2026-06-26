import { isMpWmSupportingDocAllowed } from '@/lib/mpWmSupportingDocumentUpload';
import { requireRenewalCycleId } from '@/lib/renew/renewCycleContext';
import { resolveRenewApiUrl } from '@/lib/renew/resolveRenewApiUrl';
import api from '@/utils/api';

function getId(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function unwrapRenewSectionData(response: unknown): Record<string, unknown> {
  if (!response || typeof response !== 'object') return {};
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(String(root.message ?? 'Renew section request failed'));
  }
  const layer = root.data ?? root.item ?? root;
  if (layer && typeof layer === 'object' && !Array.isArray(layer)) {
    return layer as Record<string, unknown>;
  }
  return root;
}

function renewSectionGetParams(renewalCycleId?: string | null): Record<string, string | number> {
  const cycle = requireRenewalCycleId(renewalCycleId, 'loading this section');
  return { renewalCycleId: cycle, _t: Date.now() };
}

function appendRenewScopeFields(
  form: FormData,
  payload: { urnNo: string; renewalCycleId?: string | null; renewalType?: number }
): void {
  form.append('urnNo', payload.urnNo.trim());
  form.append(
    'renewalCycleId',
    requireRenewalCycleId(payload.renewalCycleId, 'saving this section')
  );
  if (payload.renewalType !== undefined && payload.renewalType !== null) {
    form.append('renewalType', String(payload.renewalType));
  }
}

function allowedSupportingFiles(files: File[] | undefined): File[] {
  return (files ?? []).filter(isMpWmSupportingDocAllowed);
}

/** Same multipart names as uncertified `POST /process-manufacturing`. */
function appendRenewManufacturingUploadFiles(form: FormData, files: File[] | undefined): void {
  const allowed = allowedSupportingFiles(files);
  if (allowed.length === 0) return;

  const first = allowed[0];
  form.append('energyConservationSupportingDocumentsFileName', first.name);
  form.append('energyConservationSupportingDocumentsFile', first, first.name);

  const second = allowed[1];
  if (second) {
    form.append('energyConsumptionDocumentsFileName', second.name);
    form.append('energyConsumptionDocumentsFile', second, second.name);
  }

  for (let i = 2; i < allowed.length; i++) {
    form.append('energyConservationSupportingDocumentsFile', allowed[i], allowed[i].name);
  }
}

/** Same multipart names as uncertified `POST /process-waste-management`. */
function appendRenewWasteManagementUploadFiles(form: FormData, files: File[] | undefined): void {
  const allowed = allowedSupportingFiles(files);
  if (allowed.length === 0) return;
  const names = allowed.map((f) => f.name).join(',');
  form.append('wmSupportingDocumentsFileName', names);
  allowed.forEach((file) => {
    form.append('wmSupportingDocumentsFile', file, file.name);
  });
}

/** Same multipart names as uncertified `POST /process-innovation`. */
function appendRenewInnovationUploadFiles(form: FormData, files: File[] | undefined): void {
  const allowed = allowedSupportingFiles(files);
  if (allowed.length === 0) return;
  const names = allowed.map((f) => f.name).join(',');
  form.append('innovationImplementationDocumentsFileName', names);
  allowed.forEach((file) => {
    form.append('innovationImplementationDocumentsFile', file, file.name);
  });
}

function appendExistingDocumentIds(form: FormData, existingDocumentIds: number[] | undefined): void {
  const keepIds = (existingDocumentIds ?? []).map(getId).filter((id): id is number => id !== null);
  form.append('existingDocumentIds', JSON.stringify(keepIds));
}

function assertRenewSectionPostSuccess(response: unknown, sectionLabel: string): void {
  if (!response || typeof response !== 'object') return;
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(String(root.message ?? `Failed to save ${sectionLabel}`));
  }
}

export async function getRenewManufacturing(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<Record<string, unknown>> {
  const url = resolveRenewApiUrl(`/renew/process-manufacturing/${encodeURIComponent(urnNo.trim())}`);
  const response = await api.get(url, { params: renewSectionGetParams(renewalCycleId) });
  return unwrapRenewSectionData(response);
}

export async function submitRenewManufacturing(payload: {
  urnNo: string;
  renewalCycleId?: string | null;
  renewalType?: number;
  details: string;
  portableWaterDemand?: string;
  rainWaterHarvesting?: string;
  totalEnergyConsumption?: number;
  files?: File[];
  existingDocumentIds?: number[];
}): Promise<unknown> {
  const form = new FormData();
  appendRenewScopeFields(form, payload);
  form.append('beyondTheFenceInitiatives', payload.details || '');
  if (payload.portableWaterDemand !== undefined) {
    form.append('portableWaterDemand', payload.portableWaterDemand || '');
  }
  if (payload.rainWaterHarvesting !== undefined) {
    form.append('rainWaterHarvesting', payload.rainWaterHarvesting || '');
  }
  if (payload.totalEnergyConsumption !== undefined && payload.totalEnergyConsumption !== null) {
    form.append('totalEnergyConsumption', String(payload.totalEnergyConsumption));
  }
  form.append('processManufacturingStatus', '1');
  appendExistingDocumentIds(form, payload.existingDocumentIds);
  appendRenewManufacturingUploadFiles(form, payload.files);
  const response = await api.post(resolveRenewApiUrl('/renew/process-manufacturing'), form);
  assertRenewSectionPostSuccess(response, 'manufacturing process');
  return response;
}

export async function getRenewWasteManagement(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<Record<string, unknown>> {
  const url = resolveRenewApiUrl(
    `/renew/process-waste-management/${encodeURIComponent(urnNo.trim())}`
  );
  const response = await api.get(url, { params: renewSectionGetParams(renewalCycleId) });
  return unwrapRenewSectionData(response);
}

export async function submitRenewWasteManagement(payload: {
  urnNo: string;
  renewalCycleId?: string | null;
  renewalType?: number;
  details: string;
  files?: File[];
  existingDocumentIds?: number[];
}): Promise<unknown> {
  const form = new FormData();
  appendRenewScopeFields(form, payload);
  form.append('wmImplementationDetails', payload.details || '');
  form.append('processWasteManagementStatus', '1');
  appendExistingDocumentIds(form, payload.existingDocumentIds);
  appendRenewWasteManagementUploadFiles(form, payload.files);
  const response = await api.post(resolveRenewApiUrl('/renew/process-waste-management'), form);
  assertRenewSectionPostSuccess(response, 'waste management');
  return response;
}

export async function getRenewInnovation(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<Record<string, unknown>> {
  const url = resolveRenewApiUrl(`/renew/process-innovation/${encodeURIComponent(urnNo.trim())}`);
  const response = await api.get(url, { params: renewSectionGetParams(renewalCycleId) });
  return unwrapRenewSectionData(response);
}

export async function submitRenewInnovation(payload: {
  urnNo: string;
  renewalCycleId?: string | null;
  renewalType?: number;
  details: string;
  files?: File[];
  existingDocumentIds?: number[];
}): Promise<unknown> {
  const form = new FormData();
  appendRenewScopeFields(form, payload);
  form.append('innovationImplementationDetails', payload.details || '');
  form.append('processInnovationStatus', '1');
  appendExistingDocumentIds(form, payload.existingDocumentIds);
  appendRenewInnovationUploadFiles(form, payload.files);
  const response = await api.post(resolveRenewApiUrl('/renew/process-innovation'), form);
  assertRenewSectionPostSuccess(response, 'innovation');
  return response;
}

export function collectExistingDocumentIds(docs: Array<Record<string, unknown>>): number[] {
  return docs
    .map((doc) => Number(doc.productDocumentId ?? doc.product_document_id ?? doc.documentId))
    .filter((id) => Number.isFinite(id) && id > 0);
}

export function resolveRenewExistingDocumentIds(
  keepDocumentIds: number[],
  docs: Array<Record<string, unknown>>
): number[] {
  const kept = keepDocumentIds.filter((id) => Number.isFinite(id) && id > 0);
  if (kept.length > 0) return [...new Set(kept)].sort((a, b) => a - b);
  // Explicit empty keep list — retain no existing docs on this save.
  if (keepDocumentIds.length === 0) return [];
  return collectExistingDocumentIds(docs);
}
