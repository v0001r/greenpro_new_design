import { api, getPublicApiBaseUrl } from "@/lib/api";
import { publicPath } from "@/lib/publicPath";

/** Read file reference from list/detail/create/update API payloads. */
export function pickStandardFileRef(source: Record<string, unknown>): string | null {
  const candidates = [
    source.file_url,
    source.fileUrl,
    source.file,
    source.pdf,
    source.filename,
    source.pdf_filename,
    source.file_path,
    source.filePath,
    source.document,
    source.document_path,
    source.documentPath,
    source.standard_file,
    source.url,
  ];
  for (const raw of candidates) {
    if (typeof raw === "string" && raw.trim()) return raw.trim();
  }
  return null;
}

/**
 * Normalize API file refs to `/uploads/standards/...` (matches backend `file_url`).
 */
export function normalizeStandardUploadPath(raw: string): string {
  let path = raw.trim();
  if (!path || /^https?:\/\//i.test(path)) return path;

  path = path.replace(/^\/+/, "");
  if (path.startsWith("uploads/")) {
    path = path.slice("uploads/".length);
  }
  if (!path.startsWith("standards/")) {
    path = `standards/${path}`;
  }

  const segments = path.split("/").map((segment) => encodeURIComponent(segment));
  return `/uploads/${segments.join("/")}`;
}

/**
 * Browser URL for a standard PDF on the admin origin (`/admin/uploads/...` rewrite).
 */
export function buildStandardFileViewUrl(filenameOrPath: string): string {
  const raw = filenameOrPath.trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;

  const uploadsPath = normalizeStandardUploadPath(raw);

  if (typeof window !== "undefined") {
    return `${window.location.origin}${publicPath(uploadsPath)}`;
  }

  const apiBase = getPublicApiBaseUrl().replace(/\/+$/, "");
  const assetBase = apiBase.replace(/\/api$/i, "");
  if (/^https?:\/\//i.test(assetBase)) {
    return `${assetBase}${uploadsPath}`;
  }
  return publicPath(uploadsPath);
}

/**
 * Open URL in a new tab from a direct user click.
 * Uses a temporary <a target="_blank"> — browsers block `window.open` more often.
 */
function openUrlInNewTab(url: string): void {
  if (typeof document === "undefined") return;

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

/**
 * API file route (same URL axios uses). Streams local files or redirects to CloudFront — no CORS.
 */
export function buildStandardFileViewUrlById(standardId: string | number): string {
  const path = `/api/standards/${encodeURIComponent(String(standardId))}/file`;
  return api.getUri({ url: path, method: "GET" });
}

/** Open via API file route (preferred for table File column when standard id is known). */
export function openStandardFileById(standardId: string | number): void {
  openUrlInNewTab(buildStandardFileViewUrlById(standardId));
}

/** Open a resolved view URL in a new tab (direct navigation — never fetch() cross-origin). */
export function openStandardFileViewUrl(viewUrl: string): void {
  const url = viewUrl.trim();
  if (!url) {
    throw new Error("No file available for this standard.");
  }
  openUrlInNewTab(url);
}

/** Open by stored path; pass standardId when available to avoid opening raw CDN URLs from JS. */
export function openStandardFileInNewTab(
  filenameOrPath: string,
  standardId?: string | number,
): void {
  if (standardId != null && String(standardId).trim() !== "") {
    openStandardFileById(standardId);
    return;
  }
  const url = buildStandardFileViewUrl(filenameOrPath);
  if (!url) {
    throw new Error("No file available for this standard.");
  }
  openStandardFileViewUrl(url);
}
