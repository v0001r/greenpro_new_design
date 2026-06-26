import { api } from "@/lib/api";
import { resolveClientApiUrl } from "@/lib/api";
import { requireRenewalCycleId } from "@/lib/renew/renewCycleContext";
import { unwrapRenewApiData } from "@/lib/renew/renewQuickView.service";

function getId(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function renewSectionGetParams(renewalCycleId?: string | null): Record<string, string | number> {
  const cycle = requireRenewalCycleId(renewalCycleId, "loading this section");
  return { renewalCycleId: cycle, _t: Date.now() };
}

function appendRenewScopeFields(
  form: FormData,
  payload: { urnNo: string; renewalCycleId?: string | null; renewalType?: number }
): void {
  form.append("urnNo", payload.urnNo.trim());
  form.append(
    "renewalCycleId",
    requireRenewalCycleId(payload.renewalCycleId, "saving this section")
  );
  if (payload.renewalType !== undefined && payload.renewalType !== null) {
    form.append("renewalType", String(payload.renewalType));
  }
}

export async function getRenewManufacturing(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<Record<string, unknown>> {
  const url = resolveClientApiUrl(`/renew/process-manufacturing/${encodeURIComponent(urnNo.trim())}`);
  const { data } = await api.get(url, { params: renewSectionGetParams(renewalCycleId) });
  return unwrapRenewApiData<Record<string, unknown>>(data);
}

export async function submitRenewManufacturing(payload: {
  urnNo: string;
  renewalCycleId?: string | null;
  renewalType?: number;
  details: string;
  files?: File[];
  existingDocumentIds?: number[];
}): Promise<unknown> {
  const form = new FormData();
  appendRenewScopeFields(form, payload);
  form.append("beyondTheFenceInitiatives", payload.details || "");
  const keepIds = (payload.existingDocumentIds ?? [])
    .map(getId)
    .filter((id): id is number => id !== null);
  form.append("existingDocumentIds", JSON.stringify(keepIds));
  (payload.files ?? []).forEach((file) => form.append("files", file, file.name));
  return api.post(resolveClientApiUrl("/renew/process-manufacturing"), form);
}

export async function getRenewWasteManagement(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<Record<string, unknown>> {
  const url = resolveClientApiUrl(
    `/renew/process-waste-management/${encodeURIComponent(urnNo.trim())}`
  );
  const { data } = await api.get(url, { params: renewSectionGetParams(renewalCycleId) });
  return unwrapRenewApiData<Record<string, unknown>>(data);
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
  form.append("wmImplementationDetails", payload.details || "");
  const keepIds = (payload.existingDocumentIds ?? [])
    .map(getId)
    .filter((id): id is number => id !== null);
  form.append("existingDocumentIds", JSON.stringify(keepIds));
  (payload.files ?? []).forEach((file) => form.append("files", file, file.name));
  return api.post(resolveClientApiUrl("/renew/process-waste-management"), form);
}

export async function getRenewInnovation(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<Record<string, unknown>> {
  const url = resolveClientApiUrl(`/renew/process-innovation/${encodeURIComponent(urnNo.trim())}`);
  const { data } = await api.get(url, { params: renewSectionGetParams(renewalCycleId) });
  return unwrapRenewApiData<Record<string, unknown>>(data);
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
  form.append("innovationImplementationDetails", payload.details || "");
  const keepIds = (payload.existingDocumentIds ?? [])
    .map(getId)
    .filter((id): id is number => id !== null);
  form.append("existingDocumentIds", JSON.stringify(keepIds));
  (payload.files ?? []).forEach((file) => form.append("files", file, file.name));
  return api.post(resolveClientApiUrl("/renew/process-innovation"), form);
}
