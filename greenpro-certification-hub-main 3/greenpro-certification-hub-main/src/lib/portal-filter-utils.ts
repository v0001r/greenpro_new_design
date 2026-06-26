import type { PortalFilterFieldConfig } from "@/components/portal/portal-table-filters";

export function parseFilterValues(value: string): string[] {
  if (!value || value === "all") return [];
  return value.split(",").map((v) => v.trim()).filter(Boolean);
}

export function joinFilterValues(values: string[]): string {
  if (values.length === 0) return "all";
  return values.join(",");
}

export function isFilterValueActive(value: string): boolean {
  if (!value || value === "all" || value === "custom::") return false;
  return true;
}

export function getFilterFieldDefault(field: PortalFilterFieldConfig): string {
  return field.options[0]?.value ?? "all";
}

export function buildFilterDefaults(
  fields: PortalFilterFieldConfig[]
): Record<string, string> {
  return Object.fromEntries(fields.map((f) => [f.id, getFilterFieldDefault(f)]));
}

export function countDraftFilters(
  draft: Record<string, string>,
  fields: PortalFilterFieldConfig[]
): number {
  const defaults = buildFilterDefaults(fields);
  return Object.keys(defaults).filter(
    (key) => (draft[key] ?? defaults[key]) !== defaults[key]
  ).length;
}

export function optionLabel(
  options: { value: string; label: string }[],
  value: string
): string {
  const values = parseFilterValues(value);
  if (values.length === 0) return "All";
  if (values.length === 1) {
    return options.find((o) => o.value === values[0])?.label ?? values[0];
  }
  return `${values.length} selected`;
}
