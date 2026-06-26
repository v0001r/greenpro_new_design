import { resolveRenewApiUrl } from '@/lib/renew/resolveRenewApiUrl';
import api from '@/utils/api';
import type { ProcessMpManufacturingUnitDto } from '@/services/processMpManufacturingUnits.service';

function unwrapRenewUnitsList(response: unknown): unknown[] {
  if (!response || typeof response !== 'object') return [];
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(String(root.message ?? 'Renew MP units request failed'));
  }
  const layer = root.data ?? root.items ?? root;
  if (Array.isArray(layer)) return layer;
  if (layer && typeof layer === 'object') {
    const rec = layer as Record<string, unknown>;
    const nested =
      rec.process_mp_manufacturing_units ??
      rec.process_renew_mp_manufacturing_units ??
      rec.units;
    if (Array.isArray(nested)) return nested;
  }
  return [];
}

export const renewMpManufacturingUnitsService = {
  listByUrn: async (urnNo: string, renewalCycleId?: string | null): Promise<unknown[]> => {
    const url = resolveRenewApiUrl(
      `/renew/process-mp-manufacturing-units/${encodeURIComponent(urnNo.trim())}`
    );
    const cycle = String(renewalCycleId ?? '').trim();
    const response = await api.get(url, {
      params: cycle ? { renewalCycleId: cycle, renewal_cycle_id: cycle } : undefined,
    });
    return unwrapRenewUnitsList(response);
  },

  submit: async (dto: ProcessMpManufacturingUnitDto & { renewalCycleId?: string }) => {
    return api.post(resolveRenewApiUrl('/renew/process-mp-manufacturing-units'), dto);
  },

  deleteUnit: async (processMpManufacturingUnitId: number, urnNo: string) => {
    const id = processMpManufacturingUnitId;
    return api.delete(resolveRenewApiUrl(`/renew/process-mp-manufacturing-units/${id}`), {
      params: { urnNo },
    });
  },
};
