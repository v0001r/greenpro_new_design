import { api } from "@/lib/api";

export type GeographyRecord = {
  _id: string;
  name: string;
};

function pickGeographyName(row: Record<string, unknown>): string {
  return String(
    row.name ??
      row.countryName ??
      row.country_name ??
      row.stateName ??
      row.state_name ??
      ""
  ).trim();
}

/** Prefer Mongo ObjectId strings — state lookups require country `_id`, not numeric `id`. */
function normalizeGeographyId(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    return /^[a-f0-9]{24}$/i.test(trimmed) ? trimmed : "";
  }
  if (typeof value === "object") {
    const rec = value as Record<string, unknown>;
    if (typeof rec.$oid === "string") {
      const trimmed = rec.$oid.trim();
      return /^[a-f0-9]{24}$/i.test(trimmed) ? trimmed : "";
    }
  }
  return "";
}

function unwrapRecordList(data: unknown): GeographyRecord[] {
  const mapRow = (row: unknown): GeographyRecord | null => {
    if (!row || typeof row !== "object") return null;
    const rec = row as Record<string, unknown>;
    const id = normalizeGeographyId(rec._id);
    if (!id) return null;
    const name = pickGeographyName(rec);
    return { _id: id, name: name || id };
  };

  const tryArray = (candidate: unknown): GeographyRecord[] | null => {
    if (!Array.isArray(candidate)) return null;
    return candidate.map(mapRow).filter((row): row is GeographyRecord => row !== null);
  };

  const direct = tryArray(data);
  if (direct) return direct;

  if (!data || typeof data !== "object") return [];
  const root = data as Record<string, unknown>;
  const payload = root.data ?? root;

  const fromPayload = tryArray(payload);
  if (fromPayload) return fromPayload;

  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["countries", "states", "items", "rows", "data"]) {
      const fromKey = tryArray(obj[key]);
      if (fromKey) return fromKey;
    }
  }

  return [];
}

export async function fetchCountriesList(): Promise<GeographyRecord[]> {
  const { data } = await api.get<unknown>("/countries");
  return unwrapRecordList(data);
}

export async function searchCountryByName(name: string): Promise<GeographyRecord | null> {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const { data } = await api.get<unknown>(`/countries/search?name=${encodeURIComponent(trimmed)}`);
  const rows = unwrapRecordList(data);
  return rows[0] ?? null;
}

export async function fetchStatesByCountryId(countryId: string): Promise<GeographyRecord[]> {
  const trimmed = countryId.trim();
  if (!trimmed) return [];
  const { data } = await api.get<unknown>(`/states?countryId=${encodeURIComponent(trimmed)}`);
  return unwrapRecordList(data);
}
