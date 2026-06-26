'use client';

import {
  ADDITIVES_FORM_COPY,
  formatAdditivesPercentDisplay,
  type AdditivesUnitState,
} from '@/lib/rawMaterialsAdditives';
import { urnDetailsTheme } from '@/components/urn-details/urnDetailsTheme';
import {
  isRawMaterialsYearSelected,
  RAW_MATERIALS_YEAR_SELECT_LABEL,
} from '@/lib/rawMaterialsContentUnitsSubmit';

function formatRawMaterialsYearForForm(year: unknown): string {
  return isRawMaterialsYearSelected(year as string | number) ? String(year) : '';
}

type AdditivesUnitFormFieldsProps = {
  unit: AdditivesUnitState;
  unitIndex: number;
  disabled: boolean;
  yearOptions: string[];
  inputClassName: string;
  sanitizeNumeric: (value: string) => string;
  onPatchUnit: (index: number, patch: Partial<AdditivesUnitState>) => void;
};

function toNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function YearHeaderCell({
  unitId,
  section,
  disabled,
  year,
  yearOptions,
  onYearChange,
}: {
  unitId: string;
  section: string;
  disabled: boolean;
  year: string;
  yearOptions: string[];
  onYearChange: (year: string) => void;
}) {
  return (
    <th className="px-3 py-2 text-left font-semibold text-gray-600">
      <span className="mr-2 uppercase">Year:</span>
      <select
        aria-label={`Reporting year for ${section}`}
        disabled={disabled}
        value={formatRawMaterialsYearForForm(year)}
        onChange={(e) => onYearChange(e.target.value)}
        className="max-w-[140px] rounded border border-gray-300 bg-white px-2 py-1.5 text-sm font-normal text-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <option value="">{RAW_MATERIALS_YEAR_SELECT_LABEL}</option>
        {yearOptions.map((y) => (
          <option key={`${unitId}-add-${section}-yr-${y}`} value={y}>
            {y}
          </option>
        ))}
      </select>
    </th>
  );
}

export function AdditivesUnitFormFields({
  unit,
  unitIndex,
  disabled,
  yearOptions,
  inputClassName,
  sanitizeNumeric,
  onPatchUnit,
}: AdditivesUnitFormFieldsProps) {
  const ppcContent = ((toNumber(unit.ppcFlyAshUsed) / Math.max(toNumber(unit.ppcProduced), 1)) * 100).toFixed(2);
  const pscContent = ((toNumber(unit.pscSlagUsed) / Math.max(toNumber(unit.pscProduced), 1)) * 100).toFixed(2);
  const cocContent = ((toNumber(unit.cocAdditivesUsed) / Math.max(toNumber(unit.cocProduced), 1)) * 100).toFixed(2);
  const setYear = (year: string) => onPatchUnit(unitIndex, { year });

  const sectionHeading = urnDetailsTheme.blockTitle;
  const sectionSubheading = urnDetailsTheme.subheading;

  return (
    <div className="space-y-5">
      <div className="flex flex-row items-center gap-3">
        <label
          htmlFor={`additives-unit-name-${unit.id}`}
          className="shrink-0 text-xs font-bold uppercase tracking-wide text-gray-700"
        >
          Unit Name:
        </label>
        <input
          id={`additives-unit-name-${unit.id}`}
          value={unit.unitName}
          disabled={disabled}
          onChange={(e) => onPatchUnit(unitIndex, { unitName: e.target.value })}
          className="min-w-0 flex-1 rounded border border-gray-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      <div className="space-y-2">
        <div className={sectionHeading}>{ADDITIVES_FORM_COPY.ppc.title}</div>
        <div className={sectionSubheading}>Additives</div>
        <div className="text-sm text-gray-600">{ADDITIVES_FORM_COPY.ppc.intro}</div>
        <div className="overflow-x-auto rounded border border-gray-200">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-gray-600">S. NO</th>
                <th className="px-3 py-2 text-left font-semibold text-gray-600">PARAMETERS</th>
                <th className="px-3 py-2 text-left font-semibold text-gray-600">UNIT OF MEASUREMENTS</th>
                <YearHeaderCell
                  unitId={unit.id}
                  section="ppc"
                  disabled={disabled}
                  year={unit.year}
                  yearOptions={yearOptions}
                  onYearChange={setYear}
                />
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-gray-200">
                <td className="px-3 py-2">1</td>
                <td className="px-3 py-2">{ADDITIVES_FORM_COPY.ppc.row1}</td>
                <td className="px-3 py-2">Tons</td>
                <td className="px-3 py-2">
                  <input
                    disabled={disabled}
                    value={unit.ppcProduced}
                    onChange={(e) =>
                      onPatchUnit(unitIndex, { ppcProduced: sanitizeNumeric(e.target.value) })
                    }
                    className={inputClassName}
                  />
                </td>
              </tr>
              <tr className="border-t border-gray-200">
                <td className="px-3 py-2">2</td>
                <td className="px-3 py-2">{ADDITIVES_FORM_COPY.ppc.row2}</td>
                <td className="px-3 py-2">Tons</td>
                <td className="px-3 py-2">
                  <input
                    disabled={disabled}
                    value={unit.ppcFlyAshUsed}
                    onChange={(e) =>
                      onPatchUnit(unitIndex, { ppcFlyAshUsed: sanitizeNumeric(e.target.value) })
                    }
                    className={inputClassName}
                  />
                </td>
              </tr>
              <tr className="border-t border-gray-200 bg-gray-50/50">
                <td className="px-3 py-2">3</td>
                <td className="px-3 py-2">{ADDITIVES_FORM_COPY.ppc.row3}</td>
                <td className="px-3 py-2">%</td>
                <td className="px-3 py-2 text-left font-medium tabular-nums text-gray-800">
                  {formatAdditivesPercentDisplay(unit.ppcFlyAshUsed, unit.ppcProduced, ppcContent)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-2">
        <div className={sectionHeading}>{ADDITIVES_FORM_COPY.psc.title}</div>
        <div className={sectionSubheading}>Additives</div>
        <div className="text-sm text-gray-600">{ADDITIVES_FORM_COPY.psc.intro}</div>
        <div className="overflow-x-auto rounded border border-gray-200">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-gray-600">S. NO</th>
                <th className="px-3 py-2 text-left font-semibold text-gray-600">PARAMETERS</th>
                <th className="px-3 py-2 text-left font-semibold text-gray-600">UNIT OF MEASUREMENTS</th>
                <YearHeaderCell
                  unitId={unit.id}
                  section="psc"
                  disabled={disabled}
                  year={unit.year}
                  yearOptions={yearOptions}
                  onYearChange={setYear}
                />
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-gray-200">
                <td className="px-3 py-2">1</td>
                <td className="px-3 py-2">{ADDITIVES_FORM_COPY.psc.row1}</td>
                <td className="px-3 py-2">Tons</td>
                <td className="px-3 py-2">
                  <input
                    disabled={disabled}
                    value={unit.pscProduced}
                    onChange={(e) =>
                      onPatchUnit(unitIndex, { pscProduced: sanitizeNumeric(e.target.value) })
                    }
                    className={inputClassName}
                  />
                </td>
              </tr>
              <tr className="border-t border-gray-200">
                <td className="px-3 py-2">2</td>
                <td className="px-3 py-2">{ADDITIVES_FORM_COPY.psc.row2}</td>
                <td className="px-3 py-2">Tons</td>
                <td className="px-3 py-2">
                  <input
                    disabled={disabled}
                    value={unit.pscSlagUsed}
                    onChange={(e) =>
                      onPatchUnit(unitIndex, { pscSlagUsed: sanitizeNumeric(e.target.value) })
                    }
                    className={inputClassName}
                  />
                </td>
              </tr>
              <tr className="border-t border-gray-200 bg-gray-50/50">
                <td className="px-3 py-2">3</td>
                <td className="px-3 py-2">{ADDITIVES_FORM_COPY.psc.row3}</td>
                <td className="px-3 py-2">%</td>
                <td className="px-3 py-2 text-left font-medium tabular-nums text-gray-800">
                  {formatAdditivesPercentDisplay(unit.pscSlagUsed, unit.pscProduced, pscContent)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-2">
        <div className={sectionHeading}>{ADDITIVES_FORM_COPY.coc.title}</div>
        <div className={sectionSubheading}>Additives</div>
        <div className="text-sm text-gray-600">{ADDITIVES_FORM_COPY.coc.intro}</div>
        <div className="overflow-x-auto rounded border border-gray-200">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left font-semibold text-gray-600">S. NO</th>
                <th className="px-3 py-2 text-left font-semibold text-gray-600">PARAMETERS</th>
                <th className="px-3 py-2 text-left font-semibold text-gray-600">UNIT OF MEASUREMENTS</th>
                <YearHeaderCell
                  unitId={unit.id}
                  section="coc"
                  disabled={disabled}
                  year={unit.year}
                  yearOptions={yearOptions}
                  onYearChange={setYear}
                />
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-gray-200">
                <td className="px-3 py-2">1</td>
                <td className="px-3 py-2">{ADDITIVES_FORM_COPY.coc.row1}</td>
                <td className="px-3 py-2">Tons</td>
                <td className="px-3 py-2">
                  <input
                    disabled={disabled}
                    value={unit.cocProduced}
                    onChange={(e) =>
                      onPatchUnit(unitIndex, { cocProduced: sanitizeNumeric(e.target.value) })
                    }
                    className={inputClassName}
                  />
                </td>
              </tr>
              <tr className="border-t border-gray-200">
                <td className="px-3 py-2">2</td>
                <td className="px-3 py-2">{ADDITIVES_FORM_COPY.coc.row2}</td>
                <td className="px-3 py-2">Tons</td>
                <td className="px-3 py-2">
                  <input
                    disabled={disabled}
                    value={unit.cocAdditivesUsed}
                    onChange={(e) =>
                      onPatchUnit(unitIndex, { cocAdditivesUsed: sanitizeNumeric(e.target.value) })
                    }
                    className={inputClassName}
                  />
                </td>
              </tr>
              <tr className="border-t border-gray-200 bg-gray-50/50">
                <td className="px-3 py-2">3</td>
                <td className="px-3 py-2">{ADDITIVES_FORM_COPY.coc.row3}</td>
                <td className="px-3 py-2">%</td>
                <td className="px-3 py-2 text-left font-medium tabular-nums text-gray-800">
                  {formatAdditivesPercentDisplay(unit.cocAdditivesUsed, unit.cocProduced, cocContent)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
