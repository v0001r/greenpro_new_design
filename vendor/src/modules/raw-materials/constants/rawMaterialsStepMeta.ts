import type { RawMaterialsStepId, RawMaterialsStepMeta } from '../types/rawMaterials.types';

export const RAW_MATERIALS_STEP_META: RawMaterialsStepMeta[] = [
  { id: 1, code: 'RM-01', title: 'Elimination of Hazardous Substances', supportsUpload: true, formulaHint: 'Formula hint: hazardous elimination % = compliant inputs / total inputs x 100' },
  { id: 2, code: 'RM-02', title: 'Recycled Content', supportsUpload: true, formulaHint: 'Formula hint: recycled content % = recycled mass / total raw material mass x 100' },
  { id: 3, code: 'RM-03', title: 'Regional Materials', supportsUpload: true, formulaHint: 'Formula hint: regional sourcing % = regional spend / total spend x 100' },
  { id: 4, code: 'RM-04', title: 'Rapidly Renewable Materials', supportsUpload: true, formulaHint: 'Formula hint: renewable share % = renewable inputs / total inputs x 100' },
  { id: 5, code: 'RM-05', title: 'Green Supply Chain Management', supportsUpload: true, formulaHint: 'Formula hint: green supplier coverage % = qualifying suppliers / total suppliers x 100' },
  { id: 6, code: 'RM-06', title: 'Elimination of Formaldehyde', supportsUpload: true, formulaHint: 'Formula hint: formaldehyde-free % = compliant batches / total batches x 100' },
  { id: 7, code: 'RM-07', title: 'Recovery of Broken Solar Cells / Modules', supportsUpload: true, formulaHint: 'Formula hint: recovery rate % = recovered units / broken units x 100' },
  { id: 8, code: 'RM-08', title: 'Elimination of Ozone Depleting and Global Warming Substances', supportsUpload: true, formulaHint: 'Formula hint: ODS/GWP elimination % = compliant process lines / total lines x 100' },
  { id: 9, code: 'RM-09', title: 'Elimination of Prohibited Flame Retardants', supportsUpload: true, formulaHint: 'Formula hint: compliant product % = compliant products / total products x 100' },
  { id: 10, code: 'RM-10', title: 'Elimination of Prohibited Solvents', supportsUpload: true, formulaHint: 'Formula hint: solvent elimination % = solvent-free operations / total operations x 100' },
  { id: 11, code: 'RM-11', title: 'Reduce Environmental Impact due to Quarrying', supportsUpload: true, formulaHint: 'Formula hint: impact reduction % = mitigated impact score / baseline impact score x 100' },
  { id: 12, code: 'RM-12', title: 'Utilization of Alternative Raw Materials', supportsUpload: true, formulaHint: 'Formula hint: alternative material share % = alternative material volume / total volume x 100' },
  { id: 13, code: 'RM-13', title: 'Optimization of Raw Mix', supportsUpload: true, formulaHint: 'Formula hint: optimization gain % = (baseline input - optimized input) / baseline input x 100' },
  { id: 14, code: 'RM-14', title: 'Additives', supportsUpload: true, formulaHint: 'Formula hint: approved additive ratio % = approved additive quantity / total additive quantity x 100' },
  { id: 15, code: 'RM-15', title: 'Utilization of Alternative Raw Materials (RMC)', supportsUpload: true, formulaHint: 'Formula hint: RMC alternative share % = alternative RMC input / total RMC input x 100' },
];

const VALID_STEP_IDS = new Set(RAW_MATERIALS_STEP_META.map((step) => step.id));

export function parseCategoryRawMaterialForms(categoryRawMaterialForms?: string | null): RawMaterialsStepId[] {
  if (!categoryRawMaterialForms || !categoryRawMaterialForms.trim()) {
    return [];
  }

  const parsed = categoryRawMaterialForms
    .split(',')
    .map((item) => Number(item.trim()))
    .filter((id) => Number.isInteger(id) && VALID_STEP_IDS.has(id as (typeof RAW_MATERIALS_STEP_META)[number]['id']));

  return Array.from(new Set(parsed)).sort((a, b) => a - b) as RawMaterialsStepId[];
}
