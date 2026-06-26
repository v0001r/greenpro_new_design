import { api, patchMultipart, postMultipart } from "@/lib/api";
import { extractApiMessageFromBody } from "@/lib/formatApiError";
import { resolveMediaUrl } from "@/lib/resolveMediaUrl";
import axios from "axios";

export type BannerImageSource = "binary_upload" | "manual_url";

/** Wrong route often returns 400 "Banner not found" — try alternate paths like 404/405. */
function isRetryableBannerRouteError(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  const st = err.response?.status ?? 0;
  if ([404, 405, 415].includes(st)) return true;
  if (st === 400) {
    const msg = extractApiMessageFromBody(err.response?.data).toLowerCase();
    return (
      msg.includes("not found") ||
      msg.includes("was not found") ||
      msg.includes("does not exist") ||
      msg.includes("could not find")
    );
  }
  return false;
}

export type CreateBannerPayload = {
  title?: string;
  heading?: string;
  description: string;
  sequenceNumber: number;
  /** Click-through / website URL */
  targetUrl?: string;
  status?: "active" | "inactive";
  image?: File | null;
  imageUrl?: string;
};

export type UpdateBannerPayload = {
  title?: string;
  heading?: string;
  description: string;
  sequenceNumber: number;
  targetUrl?: string;
  status?: "active" | "inactive";
  image?: File | null;
  imageUrl?: string;
};




export type BannerRowLike = {
  id: string;
  imageUrl: string;
  imageSource?: BannerImageSource;
  targetUrl: string;
  heading: string;
  websiteUrl: string;
  buttonText: string;
  title: string;
  description: string;
  sequenceNumber: number;
  /** Numeric list id from API (`s_no`) when available. */
  listNumber?: number;
  createdAt?: number;
  status: boolean;
};

function parseBannerCreatedAtMs(created: unknown): number {
  if (created == null || created === "") return 0;
  const normalized = String(created).includes("T")
    ? String(created)
    : String(created).replace(" ", "T");
  const t = Date.parse(normalized);
  return Number.isFinite(t) ? t : 0;
}

function pickBannerCreatedAtMs(r: Record<string, unknown>): number {
  const candidates: unknown[] = [
    r.created_at,
    r.createdAt,
    r.created_date,
    r.createdDate,
    r.created_on,
    r.updated_at,
    r.updatedAt,
    r.updated_date,
    r.updatedDate,
  ];
  for (const c of candidates) {
    const ms = parseBannerCreatedAtMs(c);
    if (ms > 0) return ms;
  }
  return 0;
}

function pickBannerListNumber(r: Record<string, unknown>, id: string): number {
  const sNo = Number(r.s_no ?? r.sNo ?? r.serial_no ?? r.serialNo ?? 0);
  if (Number.isFinite(sNo) && sNo > 0) return sNo;
  const fromId = Number(id);
  if (Number.isFinite(fromId) && fromId > 0) return fromId;
  return 0;
}

function resolveBannerTitle(payload: { title?: string; heading?: string }): string {
  return String(payload.title ?? payload.heading ?? "").trim();
}

function resolveBannerImageUrl(raw: unknown): string {
  return resolveMediaUrl(raw);
}

function resolveBannerImageSource(raw: unknown): BannerImageSource | undefined {
  const source = String(raw ?? "").trim().toLowerCase();
  if (source === "binary_upload" || source === "upload" || source === "file" || source === "multipart") {
    return "binary_upload";
  }
  if (source === "manual_url") {
    return "manual_url";
  }
  return undefined;
}

/** POST /admin/banner — JSON body matches API contract. */
export async function createBanner(payload: CreateBannerPayload): Promise<unknown> {
  const fd = new FormData();
  if (payload.image) {
    fd.append("image", payload.image);
  }
  const imageUrl = String(payload.imageUrl ?? "").trim();
  if (!payload.image && imageUrl) {
    fd.append("imageUrl", imageUrl);
  }
  fd.append("heading", String(payload.heading ?? "").trim());
  fd.append("description", String(payload.description ?? ""));
  if (Number.isFinite(payload.sequenceNumber)) {
    fd.append("sequenceNumber", String(payload.sequenceNumber));
  }
  const targetUrl = String(payload.targetUrl ?? "").trim();
  if (targetUrl) fd.append("targetUrl", targetUrl);
  try {
    const { data } = await postMultipart<unknown>("/admin/banner", fd);
    return data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status !== 404) throw err;
    const { data } = await postMultipart<unknown>("/admin/banner/create", fd);
    return data;
  }
}

/**
 * PATCH /admin/banner/:id — updates banner fields.
 * (If your backend uses a different method/path, adjust here.)
 */
export async function updateBannerById(id: string, payload: UpdateBannerPayload): Promise<unknown> {
  const trimmed = String(id ?? "").trim();
  if (!trimmed) throw new Error("Missing banner id");
  const fd = new FormData();
  fd.append("heading", String(payload.heading ?? "").trim());
  fd.append("description", String(payload.description ?? ""));
  if (Number.isFinite(payload.sequenceNumber)) {
    fd.append("sequenceNumber", String(payload.sequenceNumber));
  }
  const targetUrl = String(payload.targetUrl ?? "").trim();
  if (targetUrl) fd.append("targetUrl", targetUrl);
  if (payload.image) fd.append("image", payload.image);
  // Always send imageUrl intent on edit:
  // - with uploaded image: send empty string to clear previous URL mapping
  // - without uploaded image: preserve/use entered URL
  const imageUrl = payload.image ? "" : String(payload.imageUrl ?? "").trim();
  fd.append("imageUrl", imageUrl);
  const encodedId = encodeURIComponent(trimmed);
  const patchCandidates = [
    `/admin/banner/${encodedId}/edit`,
    `/admin/banner/edit/${encodedId}`,
    `/admin/banner/${encodedId}`,
  ];
  for (const path of patchCandidates) {
    try {
      const { data } = await patchMultipart<unknown>(path, fd);
      return data;
    } catch (err) {
      if (!axios.isAxiosError(err) || ![404, 405].includes(err.response?.status ?? 0)) throw err;
    }
  }

  const postCandidates = [
    `/admin/banner/${encodedId}/edit`,
    `/admin/banner/edit/${encodedId}`,
    `/admin/banner/update/${encodedId}`,
  ];
  for (const path of postCandidates) {
    try {
      const { data } = await postMultipart<unknown>(path, fd);
      return data;
    } catch (err) {
      if (!axios.isAxiosError(err) || ![404, 405].includes(err.response?.status ?? 0)) throw err;
    }
  }

  throw new Error("Banner update endpoint not found");
}

/** POST /admin/banner/delete — body `{ id: string }`. */
export async function deleteBannerById(id: string): Promise<void> {
  const trimmed = String(id ?? "").trim();
  if (!trimmed) throw new Error("Missing banner id");
  const encodedId = encodeURIComponent(trimmed);

  const attempts: Array<() => Promise<unknown>> = [
    () => api.post("/admin/banner/delete", { id: trimmed }),
    () => api.post(`/admin/banner/${encodedId}/delete`),
    () => api.delete(`/admin/banner/${encodedId}`),
    () => api.delete("/admin/banner/delete", { data: { id: trimmed } }),
    () => api.post(`/admin/banner/remove`, { id: trimmed }),
    () => api.post(`/admin/banner/delete/${encodedId}`),
  ];

  let lastErr: unknown = null;
  for (const run of attempts) {
    try {
      await run();
      return;
    } catch (err) {
      lastErr = err;
      if (isRetryableBannerRouteError(err)) continue;
      throw err;
    }
  }
  if (lastErr) throw lastErr;
  throw new Error("Banner delete endpoint not found");
}

/**
 * PATCH /admin/banner/{id}/status
 * Body is optional on some backends; we send `{ status: boolean }` for clarity.
 */
export async function updateBannerStatus(id: string, status?: boolean): Promise<void> {
  const trimmed = String(id ?? "").trim();
  if (!trimmed) throw new Error("Missing banner id");
  const encodedId = encodeURIComponent(trimmed);
  const body =
    typeof status === "boolean" ? { status: status ? "active" : "inactive" } : {};

  const attempts: Array<() => Promise<unknown>> = [
    () => api.patch(`/admin/banner/${encodedId}/status`, body),
    () => api.patch(`/admin/banner/status/${encodedId}`, body),
    () => api.post(`/admin/banner/${encodedId}/status`, body),
    () => api.post(`/admin/banner/status/${encodedId}`, body),
    () => api.patch(`/admin/banner/status`, { id: trimmed, ...body }),
    () => api.post(`/admin/banner/status`, { id: trimmed, ...body }),
    () => api.put(`/admin/banner/${encodedId}/status`, body),
  ];

  let lastErr: unknown = null;
  for (const run of attempts) {
    try {
      await run();
      return;
    } catch (err) {
      lastErr = err;
      if (isRetryableBannerRouteError(err)) continue;
      throw err;
    }
  }
  if (lastErr) throw lastErr;
  throw new Error("Banner status endpoint not found");
}

/**
 * GET /admin/banner/list — `{ message, data: [{ s_no, id, imageUrl, targetUrl, heading, description, is_active }] }`.
 */
export function parseBannerListResponse(data: unknown): BannerRowLike[] {
  let rows: unknown[] = [];
  if (Array.isArray(data)) {
    rows = data;
  } else if (data && typeof data === "object") {
    const o = data as Record<string, unknown>;
    if (Array.isArray(o.data)) rows = o.data;
  }

  const mapped = rows.map((raw, index) => {
    const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    const idRaw =
      r.id ?? r._id ?? r.banner_id ?? r.bannerId ?? r.bannerID ?? r.event_id;
    const id =
      idRaw != null && String(idRaw).trim() !== ""
        ? String(idRaw)
        : `row-${index}`;

    let status = true;
    if (typeof r.is_active === "boolean") status = r.is_active;
    else if (typeof r.status === "boolean") status = r.status;
    else if (typeof r.status === "string") status = String(r.status).toLowerCase() === "active";
    else if (r.is_active != null) {
      const s = String(r.is_active).toLowerCase();
      status = s === "true" || s === "1" || s === "active";
    }

    return {
      id,
      imageUrl: resolveBannerImageUrl(
        r.banner_image ??
          r.desktopImage ??
          r.desktopImageUrl ??
          r.bannerImage ??
          r.imageUrl ??
          r.image ??
          r.banner_image_url ??
          r.bannerImageUrl
      ),
      imageSource: resolveBannerImageSource(
        r.imageSource ??
          r.image_source ??
          r.bannerImageSource ??
          r.banner_image_source ??
          r.imageType ??
          r.source
      ),
      targetUrl: String(r.websiteUrl ?? r.targetUrl ?? ""),
      heading: String(r.title ?? r.heading ?? ""),
      websiteUrl: String(r.websiteUrl ?? r.targetUrl ?? ""),
      buttonText: String(r.buttonText ?? ""),
      title: String(r.title ?? r.heading ?? ""),
      description: String(r.description ?? ""),
      sequenceNumber: Number(r.sequenceNumber ?? r.sequence_number ?? 0) || 0,
      listNumber: pickBannerListNumber(r, id),
      createdAt: pickBannerCreatedAtMs(r),
      status,
    };
  });
  return mapped;
}

/**
 * GET /admin/banner/:id — `{ message, data: { ... } }` or a plain banner object.
 * Same field mapping as list rows (`is_active` → `status`).
 */
export function parseBannerDetailResponse(data: unknown): BannerRowLike | null {
  if (data == null || typeof data !== "object") return null;
  const root = data as Record<string, unknown>;

  let inner: Record<string, unknown> | null = null;

  if (root.data != null && typeof root.data === "object") {
    const d = root.data as Record<string, unknown>;
    if (Array.isArray(d)) {
      inner = d[0] && typeof d[0] === "object" ? (d[0] as Record<string, unknown>) : null;
    } else if (typeof d.banner === "object" && d.banner) {
      inner = d.banner as Record<string, unknown>;
    } else if (typeof d.item === "object" && d.item) {
      inner = d.item as Record<string, unknown>;
    } else if (typeof d.result === "object" && d.result) {
      inner = d.result as Record<string, unknown>;
    } else {
      inner = d;
    }
  }

  if (!inner) inner = root;

  const rows = parseBannerListResponse({ data: [inner as unknown] });
  return rows[0] ?? null;
}

/** Map create response + fallback form values into a table row. */
export function bannerRowFromCreateResponse(
  data: unknown,
  sent: CreateBannerPayload & { imageUrl?: string }
): BannerRowLike {
  const root = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const inner =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : root;

  const idRaw = inner.id ?? inner._id;
  const id =
    idRaw != null && String(idRaw).trim() !== ""
      ? String(idRaw)
      : `bnr-${Date.now()}`;

  let status = true;
  if (typeof inner.status === "boolean") status = inner.status;
  else if (typeof inner.is_active === "boolean") status = inner.is_active;
  else if (typeof inner.status === "string") status = String(inner.status).toLowerCase() === "active";

  return {
    id,
    sequenceNumber:
      Number(inner.sequenceNumber ?? inner.sequence_number ?? sent.sequenceNumber ?? 0) || 0,
    status,
    imageUrl: resolveBannerImageUrl(
      inner.banner_image ??
        inner.desktopImage ??
        inner.desktopImageUrl ??
        inner.bannerImage ??
        inner.imageUrl ??
        inner.image ??
        sent.imageUrl ??
        ""
    ),
    imageSource: resolveBannerImageSource(
      inner.imageSource ?? inner.image_source ?? inner.imageType ?? inner.source
    ),
    targetUrl: String(inner.websiteUrl ?? inner.targetUrl ?? ""),
    heading: String(inner.title ?? inner.heading ?? resolveBannerTitle(sent)),
    websiteUrl: String(inner.websiteUrl ?? inner.targetUrl ?? ""),
    buttonText: String(inner.buttonText ?? ""),
    title: String(inner.title ?? inner.heading ?? resolveBannerTitle(sent)),
    description: String(inner.description ?? sent.description),
  };
}

export async function getPublicBanners(): Promise<BannerRowLike[]> {
  const candidates = ["/website/public/banners", "/website/banner/list", "/website/banners/list"];
  let lastError: unknown = null;
  for (const path of candidates) {
    try {
      const { data } = await api.get<unknown>(path);
      return parseBannerListResponse(data);
    } catch (err) {
      lastError = err;
      if (axios.isAxiosError(err) && [400, 404, 405].includes(err.response?.status ?? 0)) {
        continue;
      }
      throw err;
    }
  }
  if (lastError) throw lastError;
  return [];
}
