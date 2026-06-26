import type { MultiSelectFilterOption } from "@/components/ui/filters/MultiSelectFilter";

/** Fixed team-member sector multiselect (not loaded from GET /api/sectors). */
export const TEAM_MEMBER_SECTOR_OPTIONS: MultiSelectFilterOption[] = [
  { value: "Building", label: "Building" },
  { value: "Industries", label: "Industries" },
  { value: "Consumer Products", label: "Consumer Products" },
  { value: "Facility Services", label: "Facility Services" },
];

const ALLOWED_SECTOR_VALUES = new Set(
  TEAM_MEMBER_SECTOR_OPTIONS.map((o) => o.value)
);

const CANONICAL_BY_NORMALIZED_LABEL = new Map(
  TEAM_MEMBER_SECTOR_OPTIONS.map((o) => [normalizeSectorLabelKey(o.label), o.value])
);

function normalizeSectorLabelKey(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Keep only the four allowed sector names (case-insensitive match on label). */
export function normalizeTeamMemberSectorSelection(raw: string[]): string[] {
  return Array.from(
    new Set(
      raw
        .map((item) => {
          const trimmed = String(item ?? "").trim();
          if (!trimmed) return "";
          if (ALLOWED_SECTOR_VALUES.has(trimmed)) return trimmed;
          return CANONICAL_BY_NORMALIZED_LABEL.get(normalizeSectorLabelKey(trimmed)) ?? "";
        })
        .filter(Boolean)
    )
  );
}

function sectorNameFromApiItem(item: unknown): string {
  if (typeof item === "string") return item.trim();
  if (item == null || typeof item !== "object") return "";
  const o = item as Record<string, unknown>;
  return String(o.name ?? o.sector_name ?? o.sectorName ?? o.label ?? "").trim();
}

/** Read sector selections from team-member list/detail payloads. */
export function pickTeamMemberSectorsFromApiRecord(r: Record<string, unknown>): string[] {
  const nameLists = [
    r.sector_names,
    r.sectorNames,
    r.sector_labels,
    r.sectorLabels,
  ];
  for (const raw of nameLists) {
    if (!Array.isArray(raw)) continue;
    const names = raw
      .map((x) => (typeof x === "string" ? x.trim() : sectorNameFromApiItem(x)))
      .filter(Boolean);
    const normalized = normalizeTeamMemberSectorSelection(names);
    if (normalized.length) return normalized;
  }

  const sectorObjects = r.sectors;
  if (Array.isArray(sectorObjects)) {
    const names = sectorObjects.map(sectorNameFromApiItem).filter(Boolean);
    const normalized = normalizeTeamMemberSectorSelection(names);
    if (normalized.length) return normalized;
  }

  const singleName =
    r.sector_name ?? r.sectorName ?? r.sector_label ?? r.sectorLabel;
  if (typeof singleName === "string" && singleName.trim()) {
    const normalized = normalizeTeamMemberSectorSelection([singleName]);
    if (normalized.length) return normalized;
  }

  return [];
}
