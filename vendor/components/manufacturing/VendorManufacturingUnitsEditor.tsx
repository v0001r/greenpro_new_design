'use client';

import type { Dispatch, SetStateAction } from 'react';
import MpWmOptionalNumericInput from '@/components/manufacturing/MpWmOptionalNumericInput';
import { VendorMpAddUnitList, VendorMpUnitRowHeader } from '@/components/urn/VendorMpUnitControls';
import {
  ensureYearInOptions,
  getEcdYear1SelectOptions,
  getEcdYear2SelectOptions,
  getEcdYear3SelectOptions,
} from '@/lib/manufacturingEnergyYears';
import {
  MP_DEFAULT_PRODUCTION_MEASURE_UNIT,
  calcSpecificThermal,
  calcSpecificWater,
  calcTotalThermal,
  formatMpRenewableEnergyTableYearHeader,
  formatMpWaterConsumptionTableYearHeader,
  isRenewableYes,
  mpFormatReductionFromProductions,
  mpFormatSpecificFromProduction,
  mpFormatThermalTotal,
  parseOptionalMpNonNegative,
  reductionWithFallback,
  makeManufacturingUnit,
  type ManufacturingUnitRow,
  type MpOptionalNumber,
  type RenewableEnergyUtilization,
} from '@/lib/manufacturingProcessUnitModel';
import {
  computeReductionInSpecificElectricalSecYear1FromInputs,
  computeSpecificElectricalSecDisplayFromInputs,
} from '@/lib/manufacturingEcdApiDisplay';

export type VendorManufacturingUnitsEditorProps = {
  units: ManufacturingUnitRow[];
  setUnits: Dispatch<SetStateAction<ManufacturingUnitRow[]>>;
  disabled?: boolean;
  onRequestDeleteUnit?: (idx: number, unit: ManufacturingUnitRow) => void;
  onAddUnit: () => void;
  patchManufacturingUnit: (idx: number, patch: Partial<ManufacturingUnitRow>) => void;
  handleEcdYear1Change: (idx: number, value: string) => void;
  handleEcdYear2Change: (idx: number, value: string) => void;
  handleEcdYear3Change: (idx: number, value: string) => void;
  handleManufacturingUnitNameChange: (idx: number, unitId: string, value: string) => void;
};

const inputDisabledClass = 'disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-gray-50';

export function VendorManufacturingUnitsEditor({
  units,
  setUnits,
  disabled = false,
  onRequestDeleteUnit,
  onAddUnit,
  patchManufacturingUnit,
  handleEcdYear1Change,
  handleEcdYear2Change,
  handleEcdYear3Change,
  handleManufacturingUnitNameChange,
}: VendorManufacturingUnitsEditorProps) {
  const requestDelete = (idx: number, unit: ManufacturingUnitRow) => {
    if (onRequestDeleteUnit) {
      onRequestDeleteUnit(idx, unit);
      return;
    }
    const label = (unit.unitName || '').trim() || `Unit ${idx + 1}`;
    if (typeof window !== 'undefined' && !window.confirm(`Remove "${label}" from this renewal?`)) return;
    setUnits((prev) => {
      const filtered = prev.filter((x) => x.id !== unit.id);
      return filtered.length > 0 ? filtered : [makeManufacturingUnit()];
    });
  };

  return (
    <VendorMpAddUnitList label="Add Manufacturing Unit" onAdd={onAddUnit} disabled={disabled}>
      {units.map((u, idx) => {
        const [sec1Display, sec2Display, sec3Display] = computeSpecificElectricalSecDisplayFromInputs(u);
        const secRedDisplay = computeReductionInSpecificElectricalSecYear1FromInputs(u);

        const stc1 = calcSpecificThermal(u, 1);
        const stc2 = calcSpecificThermal(u, 2);
        const stc3 = calcSpecificThermal(u, 3);
        const stcRed = reductionWithFallback(stc1, stc2, stc3);

        const swc1 = calcSpecificWater(u, 1);
        const swc2 = calcSpecificWater(u, 2);
        const swc3 = calcSpecificWater(u, 3);
        const swcRed = reductionWithFallback(swc1, swc2, swc3);

        const elecUnitLabel = `${u.ecdElectricUnit || 'kWh'} / ${u.ecdProductionUnit || MP_DEFAULT_PRODUCTION_MEASURE_UNIT}`;
        const waterUnitLabel = `${u.wcdWaterUnit || 'Liters'} / ${u.wcdProductionUnit || MP_DEFAULT_PRODUCTION_MEASURE_UNIT}`;
        const thermalUnitLabel = `kCal / ${u.ecdProductionUnit || MP_DEFAULT_PRODUCTION_MEASURE_UNIT}`;

        return (
          <div key={u.id} className="overflow-hidden rounded-lg border border-gray-200">
            <VendorMpUnitRowHeader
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
                      id={`manufacturing-unit-name-${u.id}`}
                      value={u.unitName}
                      disabled={disabled}
                      onChange={(e) => handleManufacturingUnitNameChange(idx, u.id, e.target.value)}
                      className={`w-full rounded-lg border border-gray-300 px-3 py-2 ${inputDisabledClass}`}
                      placeholder="Unit A"
                    />
                  </div>
                  <div>
                    <div className="mb-2 text-sm font-semibold text-gray-700">Renewable Energy Utilization</div>
                    <select
                      value={u.renewableEnergyUtilization}
                      disabled={disabled}
                      onChange={(e) => {
                        const val = e.target.value as RenewableEnergyUtilization;
                        setUnits((prev) => {
                          const next = [...prev];
                          if (!next[idx]) return prev;
                          const cur: ManufacturingUnitRow = { ...next[idx], renewableEnergyUtilization: val };
                          if (val === 'no') {
                            cur.reSolarPhotovoltaic = undefined;
                            cur.reWind = undefined;
                            cur.reBiomass = undefined;
                            cur.reSolarThermal = undefined;
                            cur.reOthers = undefined;
                            cur.offsiteRenewablePower = undefined;
                            cur.reOthersUnit = 'kWh';
                          }
                          next[idx] = cur;
                          return next;
                        });
                      }}
                      className={`w-full rounded-lg border border-gray-300 bg-white px-3 py-2 ${inputDisabledClass}`}
                    >
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="mb-3 text-base font-semibold text-gray-800">Energy Consumption Details</div>
                  <div id={`mp-table-energy-${u.id}`} className="overflow-x-auto rounded-lg border border-gray-200">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">S. No</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">Parameters</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">Unit of Measurements</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">
                            <select
                              value={u.ecdYear1}
                              disabled={disabled || !u.ecdYear3}
                              onChange={(e) => handleEcdYear1Change(idx, e.target.value)}
                              className="w-full rounded border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-100"
                            >
                              {!u.ecdYear3 ? (
                                <option value="">&nbsp;</option>
                              ) : !u.ecdYear2 ? (
                                <option value="">Select Year 2 first</option>
                              ) : (
                                ensureYearInOptions(getEcdYear1SelectOptions(u, u.ecdYear1Options), u.ecdYear1).map(
                                  (y) => (
                                    <option key={`ecd-y1-${u.id}-${y}`} value={y}>
                                      {y}
                                    </option>
                                  )
                                )
                              )}
                            </select>
                          </th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">
                            <select
                              value={u.ecdYear2}
                              disabled={disabled || !u.ecdYear3}
                              onChange={(e) => handleEcdYear2Change(idx, e.target.value)}
                              className="w-full rounded border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-100"
                            >
                              {!u.ecdYear3 ? (
                                <option value="">&nbsp;</option>
                              ) : (
                                ensureYearInOptions(getEcdYear2SelectOptions(u, u.ecdYear2Options), u.ecdYear2).map(
                                  (y) => (
                                    <option key={`ecd-y2-${u.id}-${y}`} value={y}>
                                      {y}
                                    </option>
                                  )
                                )
                              )}
                            </select>
                          </th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">
                            <select
                              value={u.ecdYear3}
                              disabled={disabled}
                              onChange={(e) => handleEcdYear3Change(idx, e.target.value)}
                              className="w-full rounded border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-100"
                            >
                              <option value="">Select Year</option>
                              {ensureYearInOptions(
                                getEcdYear3SelectOptions(u.isPersistedUnit, u.ecdYearCascadeActive),
                                u.ecdYear3
                              ).map((y) => (
                                <option key={`ecd-y3-${u.id}-${y}`} value={y}>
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
                              value={u.ecdProductionUnit}
                              disabled={disabled}
                              onChange={(e) =>
                                patchManufacturingUnit(idx, {
                                  ecdProductionUnit: e.target.value,
                                  wcdProductionUnit: e.target.value,
                                })
                              }
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-50"
                            >
                              {['M³', 'Liter', 'Kgs', 'Tons', 'Units'].map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </td>
                          {([1, 2, 3] as const).map((y) => (
                            <td key={y} className="px-3 py-2">
                              <MpWmOptionalNumericInput
                                disabled={disabled}
                                value={
                                  y === 1 ? u.ecdProductionYear1 : y === 2 ? u.ecdProductionYear2 : u.ecdProductionYear3
                                }
                                onValueChange={(val) =>
                                  patchManufacturingUnit(
                                    idx,
                                    y === 1
                                      ? { ecdProductionYear1: val }
                                      : y === 2
                                        ? { ecdProductionYear2: val }
                                        : { ecdProductionYear3: val }
                                  )
                                }
                                className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                              />
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2">2</td>
                          <td className="px-3 py-2 font-medium">Electricity Consumption</td>
                          <td className="px-3 py-2">
                            <select
                              value={u.ecdElectricUnit}
                              disabled={disabled}
                              onChange={(e) => patchManufacturingUnit(idx, { ecdElectricUnit: e.target.value })}
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-50"
                            >
                              {['kWh', 'MWh'].map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </td>
                          {([1, 2, 3] as const).map((y) => (
                            <td key={y} className="px-3 py-2">
                              <MpWmOptionalNumericInput
                                disabled={disabled}
                                value={
                                  y === 1 ? u.ecdElectricYear1 : y === 2 ? u.ecdElectricYear2 : u.ecdElectricYear3
                                }
                                onValueChange={(val) =>
                                  patchManufacturingUnit(
                                    idx,
                                    y === 1
                                      ? { ecdElectricYear1: val }
                                      : y === 2
                                        ? { ecdElectricYear2: val }
                                        : { ecdElectricYear3: val }
                                  )
                                }
                                className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                              />
                            </td>
                          ))}
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">3</td>
                          <td className="px-3 py-2 font-medium">Specific Electrical Energy Consumption</td>
                          <td className="px-3 py-2">{elecUnitLabel}</td>
                          <td className="px-3 py-2">{sec1Display}</td>
                          <td className="px-3 py-2">{sec2Display}</td>
                          <td className="px-3 py-2">{sec3Display}</td>
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">4</td>
                          <td className="px-3 py-2 font-medium">Reduction in Specific Electrical Energy Consumption</td>
                          <td className="px-3 py-2">%</td>
                          <td className="px-3 py-2 text-left font-medium tabular-nums text-gray-900">
                            {secRedDisplay}
                          </td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                        </tr>
                        {([1, 2, 3] as const).flatMap((fuelNum) => {
                          const fuelUnit =
                            fuelNum === 1 ? u.ecdThermalUnitFuel1 : fuelNum === 2 ? u.ecdThermalUnitFuel2 : u.ecdThermalUnitFuel3;
                          const thermalRows = fuelNum === 1 ? 5 : fuelNum === 2 ? 7 : 9;
                          const fuelYears = [
                            fuelNum === 1
                              ? [u.ecdThermalFuel1Year1, u.ecdThermalFuel1Year2, u.ecdThermalFuel1Year3]
                              : fuelNum === 2
                                ? [u.ecdThermalFuel2Year1, u.ecdThermalFuel2Year2, u.ecdThermalFuel2Year3]
                                : [u.ecdThermalFuel3Year1, u.ecdThermalFuel3Year2, u.ecdThermalFuel3Year3],
                          ][0];
                          const calYears = [
                            fuelNum === 1
                              ? [u.ecdCalorificFuel1Year1, u.ecdCalorificFuel1Year2, u.ecdCalorificFuel1Year3]
                              : fuelNum === 2
                                ? [u.ecdCalorificFuel2Year1, u.ecdCalorificFuel2Year2, u.ecdCalorificFuel2Year3]
                                : [u.ecdCalorificFuel3Year1, u.ecdCalorificFuel3Year2, u.ecdCalorificFuel3Year3],
                          ][0];
                          const patchFuel = (y: 1 | 2 | 3, val: MpOptionalNumber) => {
                            const patch: Partial<ManufacturingUnitRow> =
                              fuelNum === 1
                                ? y === 1
                                  ? { ecdThermalFuel1Year1: val }
                                  : y === 2
                                    ? { ecdThermalFuel1Year2: val }
                                    : { ecdThermalFuel1Year3: val }
                                : fuelNum === 2
                                  ? y === 1
                                    ? { ecdThermalFuel2Year1: val }
                                    : y === 2
                                      ? { ecdThermalFuel2Year2: val }
                                      : { ecdThermalFuel2Year3: val }
                                  : y === 1
                                    ? { ecdThermalFuel3Year1: val }
                                    : y === 2
                                      ? { ecdThermalFuel3Year2: val }
                                      : { ecdThermalFuel3Year3: val };
                            patchManufacturingUnit(idx, patch);
                          };
                          const patchCal = (y: 1 | 2 | 3, val: MpOptionalNumber) => {
                            const patch: Partial<ManufacturingUnitRow> =
                              fuelNum === 1
                                ? y === 1
                                  ? { ecdCalorificFuel1Year1: val }
                                  : y === 2
                                    ? { ecdCalorificFuel1Year2: val }
                                    : { ecdCalorificFuel1Year3: val }
                                : fuelNum === 2
                                  ? y === 1
                                    ? { ecdCalorificFuel2Year1: val }
                                    : y === 2
                                      ? { ecdCalorificFuel2Year2: val }
                                      : { ecdCalorificFuel2Year3: val }
                                  : y === 1
                                    ? { ecdCalorificFuel3Year1: val }
                                    : y === 2
                                      ? { ecdCalorificFuel3Year2: val }
                                      : { ecdCalorificFuel3Year3: val };
                            patchManufacturingUnit(idx, patch);
                          };
                          return [
                            <tr key={`fuel-${fuelNum}-thermal`}>
                              <td className="px-3 py-2">{thermalRows}</td>
                              <td className="px-3 py-2 font-medium">Thermal Energy (Fuel {fuelNum})</td>
                              <td className="px-3 py-2">
                                <select
                                  value={fuelUnit}
                                  disabled={disabled}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    patchManufacturingUnit(
                                      idx,
                                      fuelNum === 1
                                        ? { ecdThermalUnitFuel1: v }
                                        : fuelNum === 2
                                          ? { ecdThermalUnitFuel2: v }
                                          : { ecdThermalUnitFuel3: v }
                                    );
                                  }}
                                  className="rounded-md border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-50"
                                >
                                  {['M³', 'Liter', 'Kgs', 'Tons', 'Units'].map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              {([1, 2, 3] as const).map((y, yi) => (
                                <td key={y} className="px-3 py-2">
                                  <MpWmOptionalNumericInput
                                    disabled={disabled}
                                    value={fuelYears[yi]}
                                    onValueChange={(val) => patchFuel(y, val)}
                                    className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                                  />
                                </td>
                              ))}
                            </tr>,
                            <tr key={`fuel-${fuelNum}-cal`}>
                              <td className="px-3 py-2">{thermalRows + 1}</td>
                              <td className="px-3 py-2 font-medium">Calorific Value (Fuel {fuelNum})</td>
                              <td className="px-3 py-2">{`kCal / ${fuelUnit}`}</td>
                              {([1, 2, 3] as const).map((y, yi) => (
                                <td key={y} className="px-3 py-2">
                                  <MpWmOptionalNumericInput
                                    disabled={disabled}
                                    value={calYears[yi]}
                                    onValueChange={(val) => patchCal(y, val)}
                                    className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                                  />
                                </td>
                              ))}
                            </tr>,
                          ];
                        })}
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">11</td>
                          <td className="px-3 py-2 font-medium">Total Thermal Energy Consumption</td>
                          <td className="px-3 py-2">kCal</td>
                          <td className="px-3 py-2">{mpFormatThermalTotal(calcTotalThermal(u, 1), u, 1)}</td>
                          <td className="px-3 py-2">{mpFormatThermalTotal(calcTotalThermal(u, 2), u, 2)}</td>
                          <td className="px-3 py-2">{mpFormatThermalTotal(calcTotalThermal(u, 3), u, 3)}</td>
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">12</td>
                          <td className="px-3 py-2 font-medium">Specific Thermal Energy Consumption</td>
                          <td className="px-3 py-2">{thermalUnitLabel}</td>
                          <td className="px-3 py-2">{mpFormatSpecificFromProduction(stc1, u.ecdProductionYear1)}</td>
                          <td className="px-3 py-2">{mpFormatSpecificFromProduction(stc2, u.ecdProductionYear2)}</td>
                          <td className="px-3 py-2">{mpFormatSpecificFromProduction(stc3, u.ecdProductionYear3)}</td>
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">13</td>
                          <td className="px-3 py-2 font-medium">Reduction in Specific Thermal Energy Consumption</td>
                          <td className="px-3 py-2">%</td>
                          <td className="px-3 py-2 text-left font-medium tabular-nums text-gray-900">
                            {mpFormatReductionFromProductions(
                              stcRed,
                              u.ecdProductionYear1,
                              u.ecdProductionYear2,
                              u.ecdProductionYear3
                            )}
                          </td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4">
                    <div className="mb-2 text-sm font-semibold text-gray-700">Energy Conservation Projects</div>
                    <textarea
                      value={u.ecdTextareaNewUnits}
                      disabled={disabled}
                      onChange={(e) => patchManufacturingUnit(idx, { ecdTextareaNewUnits: e.target.value })}
                      rows={3}
                      className={`w-full rounded-lg border border-gray-300 px-3 py-2 ${inputDisabledClass}`}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-3 text-base font-semibold text-gray-800">Water Consumption Details</div>
                  <div id={`mp-table-water-${u.id}`} className="overflow-x-auto rounded-lg border border-gray-200">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">S. No</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">Parameters</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600">Unit of Measurements</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600 mp_years_changing_class_1">
                            {formatMpWaterConsumptionTableYearHeader(u.ecdYear1)}
                          </th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600 mp_years_changing_class_2">
                            {formatMpWaterConsumptionTableYearHeader(u.ecdYear2)}
                          </th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-600 mp_years_changing_class_3">
                            {formatMpWaterConsumptionTableYearHeader(u.ecdYear3)}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        <tr>
                          <td className="px-3 py-2">1</td>
                          <td className="px-3 py-2 font-medium">Production</td>
                          <td className="px-3 py-2">{u.wcdProductionUnit}</td>
                          {([1, 2, 3] as const).map((y) => (
                            <td key={y} className="px-3 py-2">
                              <MpWmOptionalNumericInput
                                disabled={disabled}
                                value={
                                  y === 1 ? u.wcdProductionYear1 : y === 2 ? u.wcdProductionYear2 : u.wcdProductionYear3
                                }
                                onValueChange={(val) =>
                                  patchManufacturingUnit(
                                    idx,
                                    y === 1
                                      ? { wcdProductionYear1: val }
                                      : y === 2
                                        ? { wcdProductionYear2: val }
                                        : { wcdProductionYear3: val }
                                  )
                                }
                                className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                              />
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-3 py-2">2</td>
                          <td className="px-3 py-2 font-medium">Water Consumption</td>
                          <td className="px-3 py-2">
                            <select
                              value={u.wcdWaterUnit}
                              disabled={disabled}
                              onChange={(e) => patchManufacturingUnit(idx, { wcdWaterUnit: e.target.value })}
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-50"
                            >
                              {['M³', 'Liters'].map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </td>
                          {([1, 2, 3] as const).map((y) => (
                            <td key={y} className="px-3 py-2">
                              <MpWmOptionalNumericInput
                                disabled={disabled}
                                value={y === 1 ? u.wcdWaterYear1 : y === 2 ? u.wcdWaterYear2 : u.wcdWaterYear3}
                                onValueChange={(val) =>
                                  patchManufacturingUnit(
                                    idx,
                                    y === 1
                                      ? { wcdWaterYear1: val }
                                      : y === 2
                                        ? { wcdWaterYear2: val }
                                        : { wcdWaterYear3: val }
                                  )
                                }
                                className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                              />
                            </td>
                          ))}
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">3</td>
                          <td className="px-3 py-2 font-medium">Specific Water Consumption</td>
                          <td className="px-3 py-2">{waterUnitLabel}</td>
                          <td className="px-3 py-2">{mpFormatSpecificFromProduction(swc1, u.wcdProductionYear1)}</td>
                          <td className="px-3 py-2">{mpFormatSpecificFromProduction(swc2, u.wcdProductionYear2)}</td>
                          <td className="px-3 py-2">{mpFormatSpecificFromProduction(swc3, u.wcdProductionYear3)}</td>
                        </tr>
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">4</td>
                          <td className="px-3 py-2 font-medium">Reduction in Specific Water Consumption</td>
                          <td className="px-3 py-2">%</td>
                          <td className="px-3 py-2 text-left font-medium tabular-nums text-gray-900">
                            {mpFormatReductionFromProductions(
                              swcRed,
                              u.wcdProductionYear1,
                              u.wcdProductionYear2,
                              u.wcdProductionYear3
                            )}
                          </td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                          <td className="px-3 py-2 text-gray-400">—</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div>
                      <div className="mb-2 text-sm font-semibold text-gray-700">Measures Implemented</div>
                      <textarea
                        value={u.measuresImplementedMpUnits}
                        disabled={disabled}
                        onChange={(e) => patchManufacturingUnit(idx, { measuresImplementedMpUnits: e.target.value })}
                        rows={3}
                        className={`w-full rounded-lg border border-gray-300 px-3 py-2 ${inputDisabledClass}`}
                      />
                    </div>
                    <div>
                      <div className="mb-2 text-sm font-semibold text-gray-700">Details Of Rain Water Harvesting</div>
                      <textarea
                        value={u.detailsOfRainWaterHarvestingMpUnits}
                        disabled={disabled}
                        onChange={(e) =>
                          patchManufacturingUnit(idx, { detailsOfRainWaterHarvestingMpUnits: e.target.value })
                        }
                        rows={3}
                        className={`w-full rounded-lg border border-gray-300 px-3 py-2 ${inputDisabledClass}`}
                      />
                    </div>
                  </div>
                </div>

                {isRenewableYes(u.renewableEnergyUtilization) ? (
                  <div className="rounded-lg border border-gray-200 p-4">
                    <div className="mb-1 text-2xl font-semibold text-gray-700">Table: Renewable Energy</div>
                    <div className="mb-3 text-sm text-gray-600">
                      Provide Renewable Energy system details for the last financial year.
                    </div>
                    <div className="space-y-6">
                      <div id={`mp-table-renewable-onsite-${u.id}`} className="overflow-x-auto rounded-lg border border-gray-200">
                        <table className="min-w-full text-sm">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left font-semibold text-gray-600">S. No</th>
                              <th className="px-3 py-2 text-left font-semibold text-gray-600">Onsite Renewable Sources</th>
                              <th className="px-3 py-2 text-left font-semibold text-gray-600">Units</th>
                              <th className="px-3 py-2 text-left font-semibold text-gray-600 mp_years_changing_class_3">
                                {formatMpRenewableEnergyTableYearHeader(u.ecdYear3 || u.reYear || '')}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {(
                              [
                                ['Solar Photovoltaic', 'kWh', 'reSolarPhotovoltaic'],
                                ['Wind', 'kWh', 'reWind'],
                                ['Biomass', 'kCal', 'reBiomass'],
                                ['Solar Thermal', 'kCal', 'reSolarThermal'],
                              ] as const
                            ).map(([label, unitLabel, field], rowIdx) => (
                              <tr key={field}>
                                <td className="px-3 py-2">{rowIdx + 1}</td>
                                <td className="px-3 py-2">{label}</td>
                                <td className="px-3 py-2">{unitLabel}</td>
                                <td className="px-3 py-2">
                                  <MpWmOptionalNumericInput
                                    disabled={disabled}
                                    value={u[field]}
                                    onValueChange={(val) =>
                                      patchManufacturingUnit(idx, {
                                        [field]: val,
                                      } as Partial<ManufacturingUnitRow>)
                                    }
                                    className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                                  />
                                </td>
                              </tr>
                            ))}
                            <tr>
                              <td className="px-3 py-2">5</td>
                              <td className="px-3 py-2">Others</td>
                              <td className="px-3 py-2">
                                <select
                                  value={u.reOthersUnit}
                                  disabled={disabled}
                                  onChange={(e) => patchManufacturingUnit(idx, { reOthersUnit: e.target.value })}
                                  className="rounded-md border border-gray-300 bg-white px-2 py-1 disabled:bg-gray-50"
                                >
                                  {['kWh', 'kCal'].map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-3 py-2">
                                <MpWmOptionalNumericInput
                                  disabled={disabled}
                                  value={u.reOthers}
                                  onValueChange={(val) =>
                                    patchManufacturingUnit(idx, {
                                      reOthers: val,
                                    })
                                  }
                                  className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                                />
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div id={`mp-table-renewable-offsite-${u.id}`} className="overflow-x-auto rounded-lg border border-gray-200">
                        <table className="min-w-full text-sm">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left font-semibold text-gray-600">S. No</th>
                              <th className="px-3 py-2 text-left font-semibold text-gray-600">Offsite Renewable Sources</th>
                              <th className="px-3 py-2 text-left font-semibold text-gray-600">Units</th>
                              <th className="px-3 py-2 text-left font-semibold text-gray-600 mp_years_changing_class_3">
                                {formatMpRenewableEnergyTableYearHeader(u.ecdYear3 || u.reYear || '')}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className="px-3 py-2">1</td>
                              <td className="px-3 py-2">
                                Number of units of offsite renewable power wheeled through GRID
                              </td>
                              <td className="px-3 py-2">kWh</td>
                              <td className="px-3 py-2">
                                <MpWmOptionalNumericInput
                                  disabled={disabled}
                                  value={u.offsiteRenewablePower}
                                  onValueChange={(val) =>
                                    patchManufacturingUnit(idx, {
                                      offsiteRenewablePower: val,
                                    })
                                  }
                                  className={`w-28 rounded-md border border-gray-300 px-2 py-1 ${inputDisabledClass}`}
                                />
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </VendorMpAddUnitList>
  );
}
