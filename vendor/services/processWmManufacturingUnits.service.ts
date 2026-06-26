import api from '@/utils/api';

export interface ProcessWmManufacturingUnitDto {
  urnNo: string;
  unitName: string;
  /** When set, backend may update the existing unit instead of inserting a duplicate row */
  processWmManufacturingUnitId?: number;
  hazardousWasteYear1: string;
  hazardousWasteYear2: string;
  hazardousWasteYear3: string;
  hazardousWasteProductionUnit: string;
  hazardousWasteQuantityUnit: string;
  hazardousWasteProductionYear1: number | null;
  hazardousWasteProductionYear2: number | null;
  hazardousWasteProductionYear3: number | null;
  hazardousWasteQuantityYear1: number | null;
  hazardousWasteQuantityYear2: number | null;
  hazardousWasteQuantityYear3: number | null;
  nonHazardousWasteYear1: string;
  nonHazardousWasteYear2: string;
  nonHazardousWasteYear3: string;
  nonHazardousWasteProductionUnit: string;
  nonHazardousWasteWaterUnit: string; // Legacy naming, actually waste quantity unit
  nonHazardousWasteProductionYear1: number | null;
  nonHazardousWasteProductionYear2: number | null;
  nonHazardousWasteProductionYear3: number | null;
  nonHazardousWasteWaterYear1: number | null;
  nonHazardousWasteWaterYear2: number | null;
  nonHazardousWasteWaterYear3: number | null;
  calculateBulkRshwd?: number;
  calculateBulkRsnhwd?: number;
  calculateBulkRshwdMultipled?: string;
  calculateBulkRsnhwdMultipled?: string;
  wmImplementationDetailsWmUnits?: string;
}

export const processWmManufacturingUnitsService = {
  /**
   * Create waste management manufacturing unit
   * API endpoint: POST /process-wm-manufacturing-units
   */
  submit: async (dto: ProcessWmManufacturingUnitDto) => {
    return api.post('/process-wm-manufacturing-units', dto);
  },

  /**
   * Remove a saved WM manufacturing unit when the vendor deletes it in the UI.
   * Tries a few common route shapes; throws if the server still does not accept any.
   */
  deleteUnit: async (processWmManufacturingUnitId: number, urnNo: string) => {
    const id = processWmManufacturingUnitId;
    const attempts: Array<() => Promise<unknown>> = [
      () => api.delete(`/process-wm-manufacturing-units/${id}`, { params: { urnNo } }),
      () => api.delete(`/process-wm-manufacturing-units/${id}`, { params: { urn_no: urnNo } }),
      () =>
        api.delete('/process-wm-manufacturing-units', {
          params: { urnNo, processWmManufacturingUnitId: id },
        }),
      () =>
        api.delete('/process-wm-manufacturing-units', {
          params: { urn_no: urnNo, process_wm_manufacturing_unit_id: id },
        }),
      () =>
        api.delete('/process-wm-manufacturing-units', {
          data: { urnNo, processWmManufacturingUnitId: id },
        }),
      () =>
        api.delete('/process-wm-manufacturing-units', {
          data: { urn_no: urnNo, process_wm_manufacturing_unit_id: id },
        }),
      () =>
        api.post('/process-wm-manufacturing-units/delete', {
          urnNo,
          processWmManufacturingUnitId: id,
        }),
      () =>
        api.post('/process-wm-manufacturing-units/delete', {
          urn_no: urnNo,
          process_wm_manufacturing_unit_id: id,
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
