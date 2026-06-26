import { useCallback, useMemo, useState } from "react";

export type FilterValues = Record<string, string>;

/** Count filters that differ from their default (typically "all" or "") */
export function countActiveFilters(
  values: FilterValues,
  defaults: FilterValues
): number {
  return Object.keys(defaults).filter(
    (key) => (values[key] ?? defaults[key]) !== defaults[key]
  ).length;
}

export function useListFilters<T extends FilterValues>(defaults: T) {
  const [filters, setFilters] = useState<T>(defaults);

  const setFilter = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(defaults);
  }, [defaults]);

  const activeFilterCount = useMemo(
    () => countActiveFilters(filters, defaults),
    [filters, defaults]
  );

  const resetFilters = useCallback(() => {
    setFilters(defaults);
  }, [defaults]);

  return {
    filters,
    setFilters,
    setFilter,
    clearFilters,
    resetFilters,
    activeFilterCount,
    defaults,
  };
}

/** Standard active/inactive row filter */
export function matchesActiveFilter(
  active: boolean,
  filter: string
): boolean {
  if (filter === "all") return true;
  if (filter === "active") return active;
  if (filter === "inactive") return !active;
  return true;
}
