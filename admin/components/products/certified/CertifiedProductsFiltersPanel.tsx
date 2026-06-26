"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { FilterField, FilterGrid } from "@/components/ds/filter-panel";
import { MultiSelectFilter } from "@/components/ui/filters/MultiSelectFilter";
import type { MultiSelectFilterOption } from "@/components/ui/filters/MultiSelectFilter";
import { SingleSelectDropdown } from "@/components/ui/filters/SingleSelectDropdown";
import { DatePickerField } from "@/components/ui/DatePickerField";
import { motion } from "@/lib/motion";
import type { CertifiedListFilters } from "@/lib/certifiedProductsListFilters";

type CertifiedProductsFiltersPanelProps = {
  filters: CertifiedListFilters;
  onCategoryIdsChange: (values: string[]) => void;
  onCountryIdChange: (countryId: string) => void;
  onStateChange: (state: string) => void;
  onCityChange: (city: string) => void;
  onManufacturerIdsChange: (values: string[]) => void;
  onValidTillDateChange: (date: string) => void;
  categoryOptions: MultiSelectFilterOption[];
  manufacturerOptions: MultiSelectFilterOption[];
  countryOptions: MultiSelectFilterOption[];
  filterOptionsLoading?: boolean;
};

export function CertifiedProductsFiltersPanel({
  filters,
  onCategoryIdsChange,
  onCountryIdChange,
  onStateChange,
  onCityChange,
  onManufacturerIdsChange,
  onValidTillDateChange,
  categoryOptions,
  manufacturerOptions,
  countryOptions,
  filterOptionsLoading = false,
}: CertifiedProductsFiltersPanelProps) {
  const countrySelectOptions = useMemo(
    () => [{ value: "", label: "All countries" }, ...countryOptions],
    [countryOptions]
  );

  return (
    <FilterGrid className="sm:grid-cols-2 lg:grid-cols-3">
      <FilterField label="Category">
        <MultiSelectFilter
          className="w-full min-w-0"
          label="Category"
          placeholder="All categories"
          values={filters.categoryIds}
          onChange={onCategoryIdsChange}
          options={categoryOptions}
          searchable
          searchPlaceholder="Search category..."
          disabled={filterOptionsLoading}
          minWidthClassName="min-w-0"
        />
      </FilterField>

      <FilterField label="Country">
        <SingleSelectDropdown
          className="w-full min-w-0"
          label="Country"
          labelClassName="sr-only"
          value={filters.countryId}
          onChange={onCountryIdChange}
          options={countrySelectOptions}
          searchable
          searchPlaceholder="Search country..."
          listScroll="scroll"
          dropdownPosition="viewport"
          disabled={filterOptionsLoading}
        />
      </FilterField>

      <FilterField label="State">
        <input
          id="certified-filter-state"
          type="text"
          value={filters.state}
          onChange={(e) => onStateChange(e.target.value)}
          placeholder="Search state"
          disabled={filterOptionsLoading}
          className={cn(motion.input, "w-full")}
          aria-label="State"
        />
      </FilterField>

      <FilterField label="City">
        <input
          id="certified-filter-city"
          type="text"
          value={filters.city}
          onChange={(e) => onCityChange(e.target.value)}
          placeholder="City"
          disabled={filterOptionsLoading}
          className={cn(motion.input, "w-full")}
          aria-label="City"
        />
      </FilterField>

      <FilterField label="Manufacturer">
        <MultiSelectFilter
          className="w-full min-w-0"
          label="Manufacturer"
          placeholder="All manufacturers"
          values={filters.manufacturerIds}
          onChange={onManufacturerIdsChange}
          options={manufacturerOptions}
          searchable
          searchPlaceholder="Search manufacturer..."
          disabled={filterOptionsLoading}
          minWidthClassName="min-w-0"
        />
      </FilterField>

      <FilterField label="Valid till">
        <DatePickerField
          picker="month"
          label="Valid till"
          labelClassName="sr-only"
          inputClassName={cn(motion.input, "w-full")}
          id="certified-filter-valid-till"
          value={filters.validTillDate}
          onChange={onValidTillDateChange}
          disabled={filterOptionsLoading}
        />
      </FilterField>
    </FilterGrid>
  );
}
