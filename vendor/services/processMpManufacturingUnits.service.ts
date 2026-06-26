import api from '@/utils/api';
import type { EnergyConsumptionDetails } from '@/lib/manufacturingEcdApiDisplay';

// Mirrors swagger JSON inputs for /process-mp-manufacturing-units
export interface ProcessMpManufacturingUnitDto {
  urnNo: string;
  unitName: string;
  /** API enum: '1' = yes, '2' = no */
  renewableEnergyUtilization: string;
  /** When set, backend may update the existing unit instead of inserting a duplicate row */
  processMpManufacturingUnitId?: number;
  /** Renew cycle unit id (renew API only) */
  processRenewMpManufacturingUnitId?: number;

  ecdYear1: string;
  ecdYear2: string;
  ecdYear3: string;
  ecdProductionUnit: string;
  /** `null` = cell left blank; `0` = user-entered zero */
  ecdProductionYear1: number | null;
  ecdProductionYear2: number | null;
  ecdProductionYear3: number | null;
  ecdElectricUnit: string;
  ecdElectricYear1: number | null;
  ecdElectricYear2: number | null;
  ecdElectricYear3: number | null;

  ecdThermalUnitFuel1: string;
  ecdThermalUnitFuel2: string;
  ecdThermalUnitFuel3: string;
  ecdThermalFuel1Year1: number | null;
  ecdThermalFuel1Year2: number | null;
  ecdThermalFuel1Year3: number | null;
  ecdThermalFuel2Year1: number | null;
  ecdThermalFuel2Year2: number | null;
  ecdThermalFuel2Year3: number | null;
  ecdThermalFuel3Year1: number | null;
  ecdThermalFuel3Year2: number | null;
  ecdThermalFuel3Year3: number | null;
  ecdCalorificFuel1Year1: number | null;
  ecdCalorificFuel1Year2: number | null;
  ecdCalorificFuel1Year3: number | null;
  ecdCalorificFuel2Year1: number | null;
  ecdCalorificFuel2Year2: number | null;
  ecdCalorificFuel2Year3: number | null;
  ecdCalorificFuel3Year1: number | null;
  ecdCalorificFuel3Year2: number | null;
  ecdCalorificFuel3Year3: number | null;

  ecdTextareaNewUnits: string;

  wcdYear1: string;
  wcdYear2: string;
  wcdYear3: string;
  wcdProductionUnit: string;
  wcdWaterUnit: string;
  wcdProductionYear1: number | null;
  wcdProductionYear2: number | null;
  wcdProductionYear3: number | null;
  wcdWaterYear1: number | null;
  wcdWaterYear2: number | null;
  wcdWaterYear3: number | null;

  reYear: string;
  reSolarPhotovoltaic: number | null;
  reWind: number | null;
  reBiomass: number | null;
  reSolarThermal: number | null;
  reOthersUnit: string;
  reOthers: number | null;
  offsiteRenewablePower: number | null;

  processMpManufacturingUnitStatus: number;

  // calculated fields (returned by API after save — omit on submit; backend computes)
  calculateBulkSec?: number;
  calculateBulkSwc?: number;
  calculateBulkSecMultipled?: string;
  calculateBulkSwcMultipled?: string;
  energyConsumptionDetails?: EnergyConsumptionDetails;

  measuresImplementedMpUnits: string;
  detailsOfRainWaterHarvestingMpUnits: string;
}

export const processMpManufacturingUnitsService = {
  /**
   * Create process manufacturing unit data (per unit)
   * API endpoint: POST /process-mp-manufacturing-units
   */
  submit: async (dto: ProcessMpManufacturingUnitDto) => {
    return api.post('/process-mp-manufacturing-units', dto);
  },

  /**
   * Remove a saved MP manufacturing unit when the vendor deletes it in the UI.
   * Tries a few common route shapes; throws if the server still does not accept any.
   */
  deleteUnit: async (processMpManufacturingUnitId: number, urnNo: string) => {
    const id = processMpManufacturingUnitId;
    const attempts: Array<() => Promise<unknown>> = [
      () => api.delete(`/process-mp-manufacturing-units/${id}`, { params: { urnNo } }),
      () =>
        api.delete('/process-mp-manufacturing-units', {
          params: { urnNo, processMpManufacturingUnitId: id },
        }),
      () =>
        api.post('/process-mp-manufacturing-units/delete', {
          urnNo,
          processMpManufacturingUnitId: id,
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

