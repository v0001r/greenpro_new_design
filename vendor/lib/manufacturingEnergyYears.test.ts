import { describe, expect, it } from 'vitest';
import {
  applyEcdYear2Cascade,
  applyEcdYear3Cascade,
  buildDescendingYearOptions,
  buildEcdYear3OptionsEditMode,
  buildEcdYear3OptionsNewUnit,
  getCurrentCalendarYear,
  hydrateEcdYearFieldsFromSaved,
} from './manufacturingEnergyYears';

describe('manufacturingEnergyYears', () => {
  const y = getCurrentCalendarYear();

  it('builds 6 year-3 options for new unit', () => {
    expect(buildEcdYear3OptionsNewUnit()).toEqual([
      String(y),
      String(y - 1),
      String(y - 2),
      String(y - 3),
      String(y - 4),
      String(y - 5),
    ]);
  });

  it('builds 5 edit-mode year-3 options without decrement on first iteration', () => {
    expect(buildEcdYear3OptionsEditMode()).toEqual([
      String(y),
      String(y - 1),
      String(y - 2),
      String(y - 3),
      String(y - 4),
    ]);
  });

  it('cascades from year 3', () => {
    const r = applyEcdYear3Cascade(String(y))!;
    expect(r.year2Options).toEqual(buildDescendingYearOptions(y - 1, 5));
    expect(r.year1Options).toEqual(buildDescendingYearOptions(y - 2, 5));
    expect(r.ecdYear3).toBe(String(y));
    expect(r.ecdYear2).toBe(String(y - 1));
    expect(r.ecdYear1).toBe(String(y - 2));
  });

  it('sets year 1 to one year before year 2 when year 2 changes', () => {
    const r = applyEcdYear2Cascade(String(y - 2), String(y))!;
    expect(r.ecdYear2).toBe(String(y - 2));
    expect(r.ecdYear1).toBe(String(y - 3));
    expect(r.year1Options[0]).toBe(String(y - 3));
    expect(r.year1Options).not.toContain(String(y - 2));
  });

  it('clamps year 2 below year 3 when year 2 is too high', () => {
    const r = applyEcdYear2Cascade(String(y), String(y))!;
    expect(r.ecdYear2).toBe(String(y - 1));
    expect(r.ecdYear1).toBe(String(y - 2));
  });

  it('returns null when year 3 cleared', () => {
    expect(applyEcdYear3Cascade('')).toBeNull();
  });

  it('hydrates saved years with dropdown options and fixes year 1 when not before year 2', () => {
    const r = hydrateEcdYearFieldsFromSaved({
      ecdYear3: '2026',
      ecdYear2: '2024',
      ecdYear1: '2024',
    })!;
    expect(r.ecdYear3).toBe('2026');
    expect(r.ecdYear2).toBe('2024');
    expect(r.ecdYear1).toBe('2023');
    expect(r.year2Options).toContain('2024');
    expect(r.year1Options).toContain('2023');
    expect(r.ecdYearCascadeActive).toBe(true);
  });

  it('shows year 2 options whenever year 3 is saved', () => {
    const r = hydrateEcdYearFieldsFromSaved({ ecdYear3: '2026' })!;
    expect(r.year2Options.length).toBeGreaterThan(0);
    expect(r.ecdYear2).toBe('2025');
  });
});
