import axios from "axios";
import { api, postMultipart } from "@/lib/api";
import {
  buildFullSummitPatchBody,
  buildSectionPatchBody,
  parseSummitDetailPayload,
  parseSummitListPayload,
  uiSectionToApiSection,
} from "@/lib/summitMappers";
import type {
  SummitData,
  SummitListItem,
  SummitStatus,
  SummitUiSectionId,
  SummitUploadType,
} from "@/lib/summit.types";

const SUMMITS_BASE = "/admin/summits";

export class SummitApiError extends Error {
  status?: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, opts?: { status?: number; fieldErrors?: Record<string, string> }) {
    super(message);
    this.name = "SummitApiError";
    this.status = opts?.status;
    this.fieldErrors = opts?.fieldErrors;
  }
}

function extractFieldErrors(data: Record<string, unknown>): Record<string, string> | undefined {
  const fe = data.fieldErrors ?? data.errors;
  if (fe && typeof fe === "object" && !Array.isArray(fe)) {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(fe as Record<string, unknown>)) {
      if (typeof v === "string") out[k] = v;
      else if (Array.isArray(v) && v[0]) out[k] = String(v[0]);
    }
    if (Object.keys(out).length) return out;
  }
  return undefined;
}

/** Unwrap `{ success, message, data }` (and nested `data`) from API responses. */
export function unwrapSummitEnvelope<T>(body: unknown): T {
  if (body == null) throw new SummitApiError("Empty response");
  if (typeof body !== "object") return body as T;
  const o = body as Record<string, unknown>;
  if (o.success === false) {
    throw new SummitApiError(String(o.message ?? "Request failed"), {
      status: typeof o.status === "number" ? o.status : undefined,
      fieldErrors: extractFieldErrors(o),
    });
  }
  if ("data" in o && o.data != null) {
    // List endpoints return `{ data: Summit[], total, page, ... }` — keep the envelope.
    if (Array.isArray(o.data)) {
      return o as T;
    }
    return unwrapSummitEnvelope<T>(o.data);
  }
  return body as T;
}

function rethrowAxios(err: unknown): never {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const data = err.response?.data;
    if (data && typeof data === "object") {
      const o = data as Record<string, unknown>;
      const fieldErrors = extractFieldErrors(o);
      if (o.success === false || fieldErrors) {
        throw new SummitApiError(String(o.message ?? err.message), {
          status,
          fieldErrors,
        });
      }
      throw new SummitApiError(String(o.message ?? err.message), { status });
    }
    throw new SummitApiError(err.message, { status });
  }
  throw err;
}

function emptySummitListResult(limit = 50) {
  return { items: [] as SummitListItem[], total: 0, page: 1, limit, totalPages: 0 };
}

/** Backend may return 404 / "Summit not found" when the list is empty. */
export function isSummitListNotFoundError(err: unknown): boolean {
  if (err instanceof SummitApiError) {
    const msg = err.message.toLowerCase();
    if (err.status === 404 || msg.includes("not found") || msg.includes("no summits")) return true;
  }
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 404) return true;
    const data = err.response?.data;
    if (data && typeof data === "object") {
      const o = data as Record<string, unknown>;
      const msg = String(o.message ?? o.error ?? "").toLowerCase();
      if (msg.includes("not found") || msg.includes("no summits")) return true;
    }
  }
  return false;
}

export async function listSummits(params?: {
  search?: string;
  status?: SummitStatus;
  year?: string;
  page?: number;
  limit?: number;
  sort?: string;
}): Promise<{
  items: SummitListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  try {
    const { data } = await api.get<unknown>(`${SUMMITS_BASE}/list`, { params });
    return parseSummitListPayload(unwrapSummitEnvelope(data));
  } catch (e) {
    if (isSummitListNotFoundError(e)) {
      return emptySummitListResult(params?.limit ?? 50);
    }
    rethrowAxios(e);
  }
}

export type SummitFormMeta = {
  years: Array<{ value: string; label: string }>;
  occupiedYears: string[];
};

export async function fetchSummitFormMeta(excludeSummitId?: string): Promise<SummitFormMeta> {
  try {
    const params = excludeSummitId?.trim()
      ? { excludeSummitId: excludeSummitId.trim() }
      : undefined;
    const { data } = await api.get<unknown>(`${SUMMITS_BASE}/meta`, { params });
    const payload = unwrapSummitEnvelope<Record<string, unknown>>(data);
    const yearsRaw = payload.years;
    const years = Array.isArray(yearsRaw)
      ? yearsRaw
          .map((row) => {
            if (!row || typeof row !== "object") return null;
            const r = row as Record<string, unknown>;
            const value = String(r.value ?? "").trim();
            const label = String(r.label ?? value).trim();
            if (!value) return null;
            return { value, label };
          })
          .filter((row): row is { value: string; label: string } => row !== null)
      : [];
    const occupiedRaw = payload.occupiedYears;
    const occupiedYears = Array.isArray(occupiedRaw)
      ? occupiedRaw.map((y) => String(y ?? "").trim()).filter(Boolean)
      : [];
    return { years, occupiedYears };
  } catch (e) {
    rethrowAxios(e);
  }
}

export async function getSummit(id: string): Promise<SummitData> {
  try {
    const { data } = await api.get<unknown>(`${SUMMITS_BASE}/${encodeURIComponent(id)}`);
    return parseSummitDetailPayload(unwrapSummitEnvelope(data));
  } catch (e) {
    rethrowAxios(e);
  }
}

export async function createSummit(body: {
  year: string;
  title: string;
  slug?: string;
  date?: string;
  location?: string;
  status?: SummitStatus;
}): Promise<SummitData> {
  try {
    const { data } = await api.post<unknown>(SUMMITS_BASE, {
      ...body,
      status: body.status ?? "inactive",
    });
    return parseSummitDetailPayload(unwrapSummitEnvelope(data));
  } catch (e) {
    rethrowAxios(e);
  }
}

export async function updateSummit(id: string, payload: Record<string, unknown>): Promise<SummitData> {
  try {
    const { data } = await api.patch<unknown>(`${SUMMITS_BASE}/${encodeURIComponent(id)}`, payload);
    return parseSummitDetailPayload(unwrapSummitEnvelope(data));
  } catch (e) {
    rethrowAxios(e);
  }
}

export async function saveSummitSection(
  id: string,
  tab: SummitUiSectionId,
  summit: SummitData
): Promise<SummitData> {
  const section = uiSectionToApiSection(tab);
  const body = buildSectionPatchBody(tab, summit);
  try {
    const { data } = await api.patch<unknown>(
      `${SUMMITS_BASE}/${encodeURIComponent(id)}/sections/${section}`,
      body
    );
    const unwrapped = unwrapSummitEnvelope<Record<string, unknown>>(data);
    const detail =
      unwrapped.data != null && typeof unwrapped.data === "object"
        ? unwrapped.data
        : unwrapped.summit != null
          ? unwrapped.summit
          : unwrapped;
    return parseSummitDetailPayload(detail);
  } catch (e) {
    rethrowAxios(e);
  }
}

export async function updateSummitFull(summit: SummitData): Promise<SummitData> {
  return updateSummit(summit.id, buildFullSummitPatchBody(summit));
}

export async function publishSummit(id: string, status: SummitStatus): Promise<SummitData> {
  try {
    const { data } = await api.patch<unknown>(`${SUMMITS_BASE}/${encodeURIComponent(id)}/status`, {
      status,
    });
    return parseSummitDetailPayload(unwrapSummitEnvelope(data));
  } catch (e) {
    rethrowAxios(e);
  }
}

export async function deleteSummit(id: string): Promise<void> {
  try {
    const { data } = await api.delete<unknown>(`${SUMMITS_BASE}/${encodeURIComponent(id)}`);
    if (data != null && typeof data === "object") {
      unwrapSummitEnvelope(data);
    }
  } catch (e) {
    rethrowAxios(e);
  }
}

export async function uploadSummitFile(
  id: string,
  type: SummitUploadType,
  file: File,
  itemId?: string
): Promise<{ url: string; fileName: string }> {
  const q = new URLSearchParams({ type });
  if (itemId) q.set("itemId", itemId);
  const fd = new FormData();
  fd.append("file", file);
  try {
    const { data } = await postMultipart<unknown>(
      `${SUMMITS_BASE}/${encodeURIComponent(id)}/upload?${q.toString()}`,
      fd
    );
    const unwrapped = unwrapSummitEnvelope<Record<string, unknown>>(data);
    const url = String(unwrapped.url ?? "");
    const fileName = String(unwrapped.fileName ?? unwrapped.filename ?? file.name);
    return { url, fileName };
  } catch (e) {
    rethrowAxios(e);
  }
}

export async function getPublicSummit(slug: string): Promise<SummitData> {
  try {
    const { data } = await api.get<unknown>(`/website/summits/${encodeURIComponent(slug)}`);
    return parseSummitDetailPayload(unwrapSummitEnvelope(data));
  } catch (e) {
    rethrowAxios(e);
  }
}
