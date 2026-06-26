import { resolveRenewApiUrl } from '@/lib/renew/resolveRenewApiUrl';
import api from '@/utils/api';
import type { ProcessWmManufacturingUnitDto } from '@/services/processWmManufacturingUnits.service';

function unwrapRenewUnitsList(response: unknown): unknown[] {
  if (!response || typeof response !== 'object') return [];
  const root = response as Record<string, unknown>;
  if (root.success === false) {
    throw new Error(String(root.message ?? 'Renew WM units request failed'));
  }
  const layer = root.data ?? root.items ?? root;
  if (Array.isArray(layer)) return layer;
  if (layer && typeof layer === 'object') {
    const rec = layer as Record<string, unknown>;
    const nested =
      rec.process_wm_manufacturing_units ??
      rec.process_renew_wm_manufacturing_units ??
      rec.units;
    if (Array.isArray(nested)) return nested;
  }
  return [];
}

export const renewWmManufacturingUnitsService = {
  listByUrn: async (urnNo: string, renewalCycleId?: string | null): Promise<unknown[]> => {
    const url = resolveRenewApiUrl(
      `/renew/process-wm-manufacturing-units/${encodeURIComponent(urnNo.trim())}`
    );
    const cycle = String(renewalCycleId ?? '').trim();
    const response = await api.get(url, {
      params: cycle ? { renewalCycleId: cycle, renewal_cycle_id: cycle } : undefined,
    });
    return unwrapRenewUnitsList(response);
  },

  submit: async (dto: ProcessWmManufacturingUnitDto & { renewalCycleId?: string }) => {
    return api.post(resolveRenewApiUrl('/renew/process-wm-manufacturing-units'), dto);
  },

  deleteUnit: async (processWmManufacturingUnitId: number, urnNo: string) => {
    const id = processWmManufacturingUnitId;
    const attempts: Array<() => Promise<unknown>> = [
      () =>
        api.delete(resolveRenewApiUrl(`/renew/process-wm-manufacturing-units/${id}`), {
          params: { urnNo },
        }),
      () =>
        api.post(resolveRenewApiUrl('/renew/process-wm-manufacturing-units/delete'), {
          urnNo,
          processWmManufacturingUnitId: id,
        }),
    ];

    let lastError: unknown;
    for (const run of attempts) {
      try {
        return await run();
      } catch (e: unknown) {
        lastError = e;
        const status = (e as { response?: { status?: number } })?.response?.status;
        if (status !== 404 && status !== 405) {
          throw e;
        }
      }
    }
    throw lastError;
  },
};
