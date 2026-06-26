"use client";

import type { DashboardFilterOption } from "@/lib/dashboardFiltersApi";
import type { DashboardFilterUiState } from "@/lib/dashboardFilterState";
import { EmbeddedFilterPanel, FilterField, FilterGrid } from "@/components/ds/filter-panel";

function FilterSelect({
  options,
  value,
  onChange,
}: {
  options: DashboardFilterOption[];
  value: string;
  onChange: (v: string) => void;
}) {
  if (!options.length) return null;
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition-colors focus:border-[#27AE60]/40 focus:ring-1 focus:ring-[#27AE60]/20 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function DashboardFiltersBar({
  catalog,
  value,
  onChange,
  title = "Dashboard filters",
  description = "Adjust scope and period for charts and KPIs.",
  open = true,
  onClose,
}: {
  catalog: {
    periods: DashboardFilterOption[];
    years: DashboardFilterOption[];
    months: DashboardFilterOption[];
    quarters: DashboardFilterOption[];
    granularities: DashboardFilterOption[];
    regions: DashboardFilterOption[];
    productStatuses: DashboardFilterOption[];
    categories: DashboardFilterOption[];
  };
  value: DashboardFilterUiState;
  onChange: (next: DashboardFilterUiState) => void;
  title?: string;
  description?: string;
  open?: boolean;
  onClose?: () => void;
}) {
  const set = (patch: Partial<DashboardFilterUiState>) => onChange({ ...value, ...patch });

  const categoryOptions =
    catalog.categories.length > 0
      ? catalog.categories
      : [{ value: "", label: "All Categories" }];

  return (
    <EmbeddedFilterPanel
      open={open}
      title={title}
      description={description}
      onCancel={() => onClose?.()}
      onApply={() => onClose?.()}
      applyLabel="Done"
    >
      <div className="space-y-4">
        <FilterGrid className="sm:grid-cols-2 lg:grid-cols-3">
          <FilterField label="Product Status">
            <FilterSelect
              options={catalog.productStatuses}
              value={value.productStatus}
              onChange={(productStatus) => set({ productStatus })}
            />
          </FilterField>
          <FilterField label="Region">
            <FilterSelect
              options={catalog.regions}
              value={value.region}
              onChange={(region) => set({ region })}
            />
          </FilterField>
          <FilterField label="Category">
            <FilterSelect
              options={categoryOptions}
              value={value.categoryId || ""}
              onChange={(categoryId) => set({ categoryId })}
            />
          </FilterField>
        </FilterGrid>

        <FilterGrid className="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <FilterField label="Period">
            <FilterSelect
              options={catalog.periods}
              value={value.period}
              onChange={(period) => set({ period })}
            />
          </FilterField>
          <FilterField label="Year">
            <FilterSelect
              options={catalog.years}
              value={value.year}
              onChange={(year) => set({ year })}
            />
          </FilterField>
          <FilterField label="Month">
            <FilterSelect
              options={catalog.months}
              value={value.month}
              onChange={(month) => set({ month })}
            />
          </FilterField>
          <FilterField label="Quarter">
            <FilterSelect
              options={catalog.quarters}
              value={value.quarter}
              onChange={(quarter) => set({ quarter })}
            />
          </FilterField>
          <FilterField label="Granularity">
            <FilterSelect
              options={catalog.granularities}
              value={value.granularity}
              onChange={(granularity) => set({ granularity })}
            />
          </FilterField>
        </FilterGrid>
      </div>
    </EmbeddedFilterPanel>
  );
}
