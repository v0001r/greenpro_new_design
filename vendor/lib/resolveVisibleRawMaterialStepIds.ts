import { parseCategoryRawMaterialForms } from '@/src/modules/raw-materials/constants/rawMaterialsStepMeta';

export const RAW_MATERIAL_STEP_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;

function parseStepIdArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((n) => Number(n))
    .filter((id) => Number.isInteger(id) && id >= 1 && id <= 15);
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Extract `visibleRawMaterialSteps` from vendor URN details API envelope. */
export function extractVisibleRawMaterialStepsFromUrnDetailsResponse(
  response: unknown
): number[] {
  const root = record(response);
  if (!root) return [];

  const data = record(root.data) ?? root;
  const candidates: unknown[] = [
    data.visibleRawMaterialSteps,
    data.visible_raw_material_steps,
    root.visibleRawMaterialSteps,
    root.visible_raw_material_steps,
    record(data.urnContext ?? data.urn_context)?.visibleRawMaterialSteps,
    record(data.urnContext ?? data.urn_context)?.visible_raw_material_steps,
  ];

  for (const candidate of candidates) {
    const steps = parseStepIdArray(candidate);
    if (steps.length > 0) return steps;
  }

  return [];
}

/**
 * Resolve which raw-material steps (1–15) apply for the current product category.
 * Prefers API `visibleRawMaterialSteps`, then category CSV config.
 */
export function resolveVisibleRawMaterialStepIds(
  categoryRawMaterialForms: string | null | undefined,
  apiVisibleSteps?: number[] | null | undefined
): number[] {
  const fromApi = parseStepIdArray(apiVisibleSteps ?? []);
  if (fromApi.length > 0) return fromApi;

  if (categoryRawMaterialForms !== undefined && categoryRawMaterialForms !== null) {
    const parsed = parseCategoryRawMaterialForms(categoryRawMaterialForms);
    return parsed;
  }

  return [...RAW_MATERIAL_STEP_IDS];
}
