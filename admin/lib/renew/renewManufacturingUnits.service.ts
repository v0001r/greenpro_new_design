import { api } from "@/lib/api";
import { resolveClientApiUrl } from "@/lib/api";

function unwrapRenewUnitsList(response: unknown): unknown[] {
  if (!response || typeof response !== "object") return [];
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(String(root.message ?? "Renew units request failed"));
  }
  const layer = root.data ?? root.items ?? root;
  if (Array.isArray(layer)) return layer;
  if (layer && typeof layer === "object") {
    const rec = layer as Record<string, unknown>;
    const nested =
      rec.process_mp_manufacturing_units ??
      rec.process_renew_mp_manufacturing_units ??
      rec.process_wm_manufacturing_units ??
      rec.process_renew_wm_manufacturing_units ??
      rec.units;
    if (Array.isArray(nested)) return nested;
  }
  return [];
}

export async function listRenewMpManufacturingUnitsByUrn(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<unknown[]> {
  const url = resolveClientApiUrl(
    `/renew/process-mp-manufacturing-units/${encodeURIComponent(urnNo.trim())}`
  );
  const cycle = String(renewalCycleId ?? '').trim();
  const { data } = await api.get(url, {
    params: cycle ? { renewalCycleId: cycle, renewal_cycle_id: cycle } : undefined,
  });
  return unwrapRenewUnitsList(data);
}

export async function listRenewWmManufacturingUnitsByUrn(
  urnNo: string,
  renewalCycleId?: string | null
): Promise<unknown[]> {
  const url = resolveClientApiUrl(
    `/renew/process-wm-manufacturing-units/${encodeURIComponent(urnNo.trim())}`
  );
  const cycle = String(renewalCycleId ?? '').trim();
  const { data } = await api.get(url, {
    params: cycle ? { renewalCycleId: cycle, renewal_cycle_id: cycle } : undefined,
  });
  return unwrapRenewUnitsList(data);
}

export function readMpUnitsFromRenewSection(section: Record<string, unknown>): unknown[] {
  for (const key of [
    "process_mp_manufacturing_units",
    "process_renew_mp_manufacturing_units",
    "manufacturingUnits",
    "units",
  ]) {
    const value = section[key];
    if (Array.isArray(value) && value.length > 0) return value;
  }
  return [];
}

export function readWmUnitsFromRenewSection(section: Record<string, unknown>): unknown[] {
  for (const key of [
    "process_wm_manufacturing_units",
    "process_renew_wm_manufacturing_units",
    "wasteManagementUnits",
    "units",
  ]) {
    const value = section[key];
    if (Array.isArray(value) && value.length > 0) return value;
  }
  return [];
}
