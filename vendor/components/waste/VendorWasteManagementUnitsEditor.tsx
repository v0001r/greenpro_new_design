'use client';

import type { Dispatch, SetStateAction } from 'react';
import { VendorMpAddUnitList, VendorMpUnitRowHeader } from '@/components/urn/VendorMpUnitControls';
import {
  ensureYearInOptions,
  getEcdYear1SelectOptions,
  getEcdYear2SelectOptions,
  getEcdYear3SelectOptions,
} from '@/lib/manufacturingEnergyYears';
import {
  type WasteManagementUnitRow,
  makeWasteManagementUnit,
  calcSpecificHazardousWaste,
  calcSpecificNonHazardousWaste,
  getWasteUnitLabel,
  formatWmCalc,
  mpNumericCellDisplay,
  parseOptionalMpNonNegative,
  mpFormatReductionFromProductions,
  reductionWithFallback,
} from '@/lib/wasteManagementProcessUnitModel';

export type VendorWasteManagementUnitsEditorProps = {
  units: WasteManagementUnitRow[];
  setUnits: Dispatch<SetStateAction<WasteManagementUnitRow[]>>;
  disabled?: boolean;
  onRequestDeleteUnit?: (idx: number, unit: WasteManagementUnitRow) => void;
  onAddUnit: () => void;
  patchWasteManagementUnit: (idx: number, patch: Partial<WasteManagementUnitRow>) => void;
  handleHazardousWasteYear1Change: (idx: number, value: string) => void;
  handleHazardousWasteYear2Change: (idx: number, value: string) => void;
  handleHazardousWasteYear3Change: (idx: number, value: string) => void;
  handleWasteManagementUnitNameChange: (unitIndex: number, unitId: string, value: string) => void;
};

const inputDisabledClass = 'disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-gray-50';
const PRODUCTION_UNIT_OPTIONS = ['M³', 'Liter', 'Kgs', 'Tons', 'Units'] as const;
const WASTE_QUANTITY_UNIT_OPTIONS = ['Kgs', 'Tons'] as const;

export function VendorWasteManagementUnitsEditor({
  units,
  setUnits,
  disabled = false,
  onRequestDeleteUnit,
  onAddUnit,
  patchWasteManagementUnit,
  handleHazardousWasteYear1Change,
  handleHazardousWasteYear2Change,
  handleHazardousWasteYear3Change,
  handleWasteManagementUnitNameChange,
}: VendorWasteManagementUnitsEditorProps) {
  const requestDelete = (idx: number, unit: WasteManagementUnitRow) => {
    if (onRequestDeleteUnit) {
      onRequestDeleteUnit(idx, unit);
      return;
    }
    const label = (unit.unitName || '').trim() || `Unit ${idx + 1}`;
    if (typeof window !== 'undefined' && !window.confirm(`Remove "${label}" from this renewal?`)) return;
    setUnits((prev) => {
      const filtered = prev.filter((x) => x.id !== unit.id);
      return filtered.length > 0 ? filtered : [makeWasteManagementUnit()];
    });
  };

  return (
    <VendorMpAddUnitList label="Add Waste Management Unit" onAdd={onAddUnit} disabled={disabled}>
      {units.map((u, idx) => {
        const hazSpec1 = calcSpecificHazardousWaste(u, 1);
        const hazSpec2 = calcSpecificHazardousWaste(u, 2);
        const hazSpec3 = calcSpecificHazardousWaste(u, 3);
        const hazReductionPrimary = reductionWithFallback(hazSpec1, hazSpec2, hazSpec3);

        const nonHazSpec1 = calcSpecificNonHazardousWaste(u, 1);
        const nonHazSpec2 = calcSpecificNonHazardousWaste(u, 2);
        const nonHazSpec3 = calcSpecificNonHazardousWaste(u, 3);
        const nonHazReductionPrimary = reductionWithFallback(nonHazSpec1, nonHazSpec2, nonHazSpec3);

        const hazUnitLabel = getWasteUnitLabel(u.hazardousWasteQuantityUnit, u.hazardousWasteProductionUnit);
        const nonHazUnitLabel = getWasteUnitLabel(u.nonHazardousWasteWaterUnit, u.nonHazardousWasteProductionUnit);

        const hazYears = {
          ecdYear1: u.hazardousWasteYear1,
          ecdYear2: u.hazardousWasteYear2,
          ecdYear3: u.hazardousWasteYear3,
        };

        return (
          <div key={u.id} className="overflow-hidden rounded-lg border border-gray-200">
            <VendorMpUnitRowHeader
              title="Manufacturing Unit"
              isOpen={u.isOpen}
              disabled={disabled}
              showDelete={idx > 0}
              onToggle={() =>
                setUnits((prev) => {
                  const next = [...prev];
                  if (!next[idx]) return prev;
                  next[idx] = { ...next[idx], isOpen: !next[idx].isOpen };
                  return next;
                })
              }
              onDelete={() => requestDelete(idx, u)}
            />

            {u.isOpen ? (
              <div className="space-y-6 p-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div>
                    <div className="mb-2 text-sm font-semibold text-gray-700">Unit Name</div>
                    <input
                      id={`waste-management-unit-name-${u.id}`}
                      value={u.unitName}
                      disabled={disabled}
                      onChange={(e) => handleWasteManagementUnitNameChange(idx, u.id, e.target.value)}
                      className={`w-full rounded-lg border border-gray-300 px-3 py-2 ${inputDisabledClass}`}
                      placeholder="Unit A"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-3 text-base font-semibold text-gray-800">Hazardous Waste</div>
                  <div className="mb-3 text-sm text-gray-600">
                    Provide the details of hazardous waste generated in the last three years.
                  </div>
                  <div id={`wm-table-hazardous-${u.id}`} className="overflow-x-auto rounded-lg border border-gray-200">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">S. No</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">Parameters</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">Unit of Measurements</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">
                            <select
                              value={u.hazardousWasteYear1}
                              disabled={disabled || !u.hazardousWasteYear3}
                              onChange={(e) => handleHazardousWasteYear1Change(idx, e.target.value)}
                              className="w-full rounded border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-100"
                            >
                              {!u.hazardousWasteYear3 ? (
                                <option value="">&nbsp;</option>
                              ) : !u.hazardousWasteYear2 ? (
                                <option value="">Select Year 2 first</option>
                              ) : (
                                ensureYearInOptions(
                                  getEcdYear1SelectOptions(hazYears, u.hazardousWasteYear1Options),
                                  u.hazardousWasteYear1
                                ).map((y) => (
                                  <option key={`haz-y1-${u.id}-${y}`} value={y}>
                                    {y}
                                  </option>
                                ))
                              )}
                            </select>
                          </th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">
                            <select
                              value={u.hazardousWasteYear2}
                              disabled={disabled || !u.hazardousWasteYear3}
                              onChange={(e) => handleHazardousWasteYear2Change(idx, e.target.value)}
                              className="w-full rounded border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-100"
                            >
                              {!u.hazardousWasteYear3 ? (
                                <option value="">&nbsp;</option>
                              ) : (
                                ensureYearInOptions(
                                  getEcdYear2SelectOptions(hazYears, u.hazardousWasteYear2Options),
                                  u.hazardousWasteYear2
                                ).map((y) => (
                                  <option key={`haz-y2-${u.id}-${y}`} value={y}>
                                    {y}
                                  </option>
                                ))
                              )}
                            </select>
                          </th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">
                            <select
                              value={u.hazardousWasteYear3}
                              disabled={disabled}
                              onChange={(e) => handleHazardousWasteYear3Change(idx, e.target.value)}
                              className="w-full rounded border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-100"
                            >
                              <option value="">Select Year</option>
                              {ensureYearInOptions(
                                getEcdYear3SelectOptions(u.isPersistedWasteUnit ?? false, u.hazardousYearCascadeActive),
                                u.hazardousWasteYear3
                              ).map((y) => (
                                <option key={`haz-y3-${u.id}-${y}`} value={y}>
                                  {y}
                                </option>
                              ))}
                            </select>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        <tr>
                          <td className="px-3 py-2">1</td>
                          <td className="px-3 py-2 font-medium">Production</td>
                          <td className="px-3 py-2">
                            <select
                              value={u.hazardousWasteProductionUnit}
                              disabled={disabled}
                              onChange={(e) =>
                                patchWasteManagementUnit(idx, { hazardousWasteProductionUnit: e.target.value })
                              }
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-50"
                            >
                              {PRODUCTION_UNIT_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </td>
                          {([1, 2, 3] as const).map((y) => (
                            <td key={y} className="px-3 py-2">
                              <input
                                type="text"
                                inputMode="decimal"
                                autoComplete="off"
                                disabled={disabled}
                                value={mpNumericCellDisplay(
                                  y === 1
                                    ? u.hazardousWasteProductionYear1
                                    : y === 2
                                      ? u.hazardousWasteProductionYear2
                                      : u.hazardousWasteProductionYear3
                                )}
                                onChange={(e) => {
                                  const val = parseOptionalMpNonNegative(e.target.value);
                                  patchWasteManagementUnit(
                                    idx,
                                    y === 1
                                      ? { hazardousWasteProductionYear1: val }
                                      : y === 2
                                        ? { hazardousWasteProductionYear2: val }
                                        : { hazardousWasteProductionYear3: val }
                                  );
                                }}
                                onWheel={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  e.currentTarget.blur();
                                }}
                                className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                              />
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2">2</td>
                          <td className="px-3 py-2 font-medium">Quantity of Hazardous Waste Generated</td>
                          <td className="px-3 py-2">
                            <select
                              value={u.hazardousWasteQuantityUnit}
                              disabled={disabled}
                              onChange={(e) =>
                                patchWasteManagementUnit(idx, { hazardousWasteQuantityUnit: e.target.value })
                              }
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-50"
                            >
                              {WASTE_QUANTITY_UNIT_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </td>
                          {([1, 2, 3] as const).map((y) => (
                            <td key={y} className="px-3 py-2">
                              <input
                                type="text"
                                inputMode="decimal"
                                autoComplete="off"
                                disabled={disabled}
                                value={mpNumericCellDisplay(
                                  y === 1
                                    ? u.hazardousWasteQuantityYear1
                                    : y === 2
                                      ? u.hazardousWasteQuantityYear2
                                      : u.hazardousWasteQuantityYear3
                                )}
                                onChange={(e) => {
                                  const val = parseOptionalMpNonNegative(e.target.value);
                                  patchWasteManagementUnit(
                                    idx,
                                    y === 1
                                      ? { hazardousWasteQuantityYear1: val }
                                      : y === 2
                                        ? { hazardousWasteQuantityYear2: val }
                                        : { hazardousWasteQuantityYear3: val }
                                  );
                                }}
                                onWheel={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  e.currentTarget.blur();
                                }}
                                className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                              />
                            </td>
                          ))}
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">3</td>
                          <td className="px-3 py-2 font-medium">Specific Hazardous Waste Disposed</td>
                          <td className="px-3 py-2">{hazUnitLabel}</td>
                          <td className="px-3 py-2">{formatWmCalc(hazSpec1)}</td>
                          <td className="px-3 py-2">{formatWmCalc(hazSpec2)}</td>
                          <td className="px-3 py-2">{formatWmCalc(hazSpec3)}</td>
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">4</td>
                          <td className="px-3 py-2 font-medium">Reduction in Specific Hazardous Waste Disposal</td>
                          <td className="px-3 py-2">%</td>
                          <td className="px-3 py-2 text-left font-medium tabular-nums text-gray-900">
                            {mpFormatReductionFromProductions(
                              hazReductionPrimary,
                              u.hazardousWasteProductionYear1,
                              u.hazardousWasteProductionYear2,
                              u.hazardousWasteProductionYear3
                            )}
                          </td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <div className="mb-3 text-base font-semibold text-gray-800">Non Hazardous Waste</div>
                  <div className="mb-3 text-sm text-gray-600">
                    Provide the details of non hazardous waste generated in the last three years.
                  </div>
                  <div id={`wm-table-nonHazardous-${u.id}`} className="overflow-x-auto rounded-lg border border-gray-200">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">S. No</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">Parameters</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">Unit of Measurements</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">
                            {u.hazardousWasteYear1 || '—'}
                          </th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">
                            {u.hazardousWasteYear2 || '—'}
                          </th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">
                            {u.hazardousWasteYear3 || '—'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        <tr>
                          <td className="px-3 py-2">1</td>
                          <td className="px-3 py-2 font-medium">Production</td>
                          <td className="px-3 py-2">
                            <select
                              value={u.nonHazardousWasteProductionUnit}
                              disabled={disabled}
                              onChange={(e) =>
                                patchWasteManagementUnit(idx, { nonHazardousWasteProductionUnit: e.target.value })
                              }
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-50"
                            >
                              {PRODUCTION_UNIT_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </td>
                          {([1, 2, 3] as const).map((y) => (
                            <td key={y} className="px-3 py-2">
                              <input
                                type="text"
                                inputMode="decimal"
                                autoComplete="off"
                                disabled={disabled}
                                value={mpNumericCellDisplay(
                                  y === 1
                                    ? u.nonHazardousWasteProductionYear1
                                    : y === 2
                                      ? u.nonHazardousWasteProductionYear2
                                      : u.nonHazardousWasteProductionYear3
                                )}
                                onChange={(e) => {
                                  const val = parseOptionalMpNonNegative(e.target.value);
                                  patchWasteManagementUnit(
                                    idx,
                                    y === 1
                                      ? { nonHazardousWasteProductionYear1: val }
                                      : y === 2
                                        ? { nonHazardousWasteProductionYear2: val }
                                        : { nonHazardousWasteProductionYear3: val }
                                  );
                                }}
                                onWheel={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  e.currentTarget.blur();
                                }}
                                className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                              />
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2">2</td>
                          <td className="px-3 py-2 font-medium">Quantity of Non Hazardous Waste Generated</td>
                          <td className="px-3 py-2">
                            <select
                              value={u.nonHazardousWasteWaterUnit}
                              disabled={disabled}
                              onChange={(e) =>
                                patchWasteManagementUnit(idx, { nonHazardousWasteWaterUnit: e.target.value })
                              }
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-50"
                            >
                              {WASTE_QUANTITY_UNIT_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </td>
                          {([1, 2, 3] as const).map((y) => (
                            <td key={y} className="px-3 py-2">
                              <input
                                type="text"
                                inputMode="decimal"
                                autoComplete="off"
                                disabled={disabled}
                                value={mpNumericCellDisplay(
                                  y === 1
                                    ? u.nonHazardousWasteWaterYear1
                                    : y === 2
                                      ? u.nonHazardousWasteWaterYear2
                                      : u.nonHazardousWasteWaterYear3
                                )}
                                onChange={(e) => {
                                  const val = parseOptionalMpNonNegative(e.target.value);
                                  patchWasteManagementUnit(
                                    idx,
                                    y === 1
                                      ? { nonHazardousWasteWaterYear1: val }
                                      : y === 2
                                        ? { nonHazardousWasteWaterYear2: val }
                                        : { nonHazardousWasteWaterYear3: val }
                                  );
                                }}
                                onWheel={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  e.currentTarget.blur();
                                }}
                                className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                              />
                            </td>
                          ))}
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">3</td>
                          <td className="px-3 py-2 font-medium">Specific Non Hazardous Waste Disposed</td>
                          <td className="px-3 py-2">{nonHazUnitLabel}</td>
                          <td className="px-3 py-2">{formatWmCalc(nonHazSpec1)}</td>
                          <td className="px-3 py-2">{formatWmCalc(nonHazSpec2)}</td>
                          <td className="px-3 py-2">{formatWmCalc(nonHazSpec3)}</td>
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">4</td>
                          <td className="px-3 py-2 font-medium">Reduction in Specific Non Hazardous Waste Disposal</td>
                          <td className="px-3 py-2">%</td>
                          <td className="px-3 py-2 text-left font-medium tabular-nums text-gray-900">
                            {mpFormatReductionFromProductions(
                              nonHazReductionPrimary,
                              u.nonHazardousWasteProductionYear1,
                              u.nonHazardousWasteProductionYear2,
                              u.nonHazardousWasteProductionYear3
                            )}
                          </td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div id={`wm-implementation-details-${u.id}`}>
                  <div className="mb-2 text-sm text-gray-600">
                    Provide the details of the waste management related projects implemented by the company for reducing
                    hazardous and non hazardous waste generation and disposal.
                  </div>
                  <textarea
                    id={`wm-implementation-details-input-${u.id}`}
                    value={u.wmImplementationDetailsWmUnits}
                    disabled={disabled}
                    onChange={(e) =>
                      patchWasteManagementUnit(idx, { wmImplementationDetailsWmUnits: e.target.value })
                    }
                    rows={3}
                    className={`w-full rounded-lg border border-gray-300 px-3 py-2 ${inputDisabledClass}`}
                    placeholder="Waste management implementation details"
                  />
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </VendorMpAddUnitList>
  );
}
