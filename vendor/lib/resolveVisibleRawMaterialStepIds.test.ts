import { describe, expect, it } from 'vitest';
import {
  extractVisibleRawMaterialStepsFromUrnDetailsResponse,
  resolveVisibleRawMaterialStepIds,
} from '@/lib/resolveVisibleRawMaterialStepIds';

describe('resolveVisibleRawMaterialStepIds', () => {
  it('prefers API visible steps when provided', () => {
    expect(resolveVisibleRawMaterialStepIds('1,2,3,4,5', [2, 14])).toEqual([2, 14]);
  });

  it('parses category CSV when API steps are absent', () => {
    expect(resolveVisibleRawMaterialStepIds('1,2', undefined)).toEqual([1, 2]);
  });

  it('returns empty when category config is present but blank', () => {
    expect(resolveVisibleRawMaterialStepIds('', null)).toEqual([]);
  });

  it('defaults to all steps when category config is missing', () => {
    expect(resolveVisibleRawMaterialStepIds(undefined, undefined)).toHaveLength(15);
  });

  it('extracts visible steps from urn details envelope', () => {
    expect(
      extractVisibleRawMaterialStepsFromUrnDetailsResponse({
        data: { visibleRawMaterialSteps: [1, 3] },
      })
    ).toEqual([1, 3]);
  });
});
