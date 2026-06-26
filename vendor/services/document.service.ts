import api from '@/utils/api';

export type DocumentSectionKey =
  | 'product_design'
  | 'product_performance'
  | 'raw_materials_hazardous_products'
  | 'raw_materials_recycled_content'
  | 'raw_materials_regional_materials'
  | 'raw_materials_rapidly_renewable_materials'
  | 'raw_materials_green_supply'
  | 'raw_materials_elimination_of_formaldehyde'
  | 'raw_materials_recovery'
  | 'raw_materials_elimination_of_ozone_depleting_global_warming_substances'
  | 'raw_materials_elimination_of_prohibited_flame'
  | 'raw_materials_elimination_of_prohibited_flame_solvents'
  | 'raw_materials_reduce_enviromental'
  | 'raw_materials_reduce_environmental'
  | 'raw_materials_utilization'
  | 'raw_materials_optimization_of_raw_mix'
  | 'raw_materials_alternative_raw_materials'
  | 'raw_materials_raw_mix_optimization'
  | 'raw_materials_additives'
  | 'raw_materials_utilization_rmc'
  | 'raw_materials_rmc_alternative_raw_materials'
  | 'process_manufacturing'
  | 'process_waste_management'
  | 'process_life_cycle_approach'
  | 'process_product_stewardship'
  | 'process_innovation';

export const documentService = {
  /**
   * Soft delete an initial-certification section document.
   * API endpoint: DELETE /documents/{documentId}?urnNo=...&sectionKey=...
   */
  deleteDocument: async (documentId: number, urnNo: string, sectionKey?: DocumentSectionKey) => {
    return api.delete(`/documents/${documentId}`, {
      params: {
        urnNo,
        ...(sectionKey ? { sectionKey } : {}),
      },
    });
  },

  /**
   * Soft delete a renew-cycle document (scoped by processType + renewalCycleId).
   */
  deleteRenewDocument: async (
    documentId: number,
    urnNo: string,
    sectionKey: string,
    renewalCycleId: string
  ) => {
    return api.delete(`/documents/${documentId}`, {
      params: {
        urnNo,
        sectionKey,
        processType: 'renewal',
        renewalCycleId: renewalCycleId.trim(),
      },
    });
  },
};
