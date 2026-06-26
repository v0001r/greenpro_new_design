import type { AxiosResponse } from "axios";
import axios from "axios";
import { api, getPublicApiBaseUrl, getStoredToken } from "@/lib/api";
import { contentTypeForBlob } from "@/lib/axiosBlobHeaders";
import { formatApiError } from "@/lib/formatApiError";
import { downloadBlobInBrowser } from "@/lib/adminBrowserFileDownload";
import {
  ADMIN_NO_DATA_TO_EXPORT_MESSAGE,
  isAdminNoDataToExportMessage,
} from "@/lib/adminExportToast";
import { ADMIN_PRODUCTS_EXPORT_PATH } from "@/lib/uncertifiedProductWorkflow";
import { resolveUploadFileUrl } from "@/lib/uploadFileUrl";

const EXPORT_TIMEOUT_MS = 120_000;
const DEFAULT_FILE_NAME = "products_export.xlsx";

function parseContentDisposition(disposition: string): string {
  const fileNameMatch = disposition.match(/filename\*?=(?:UTF-8''")?([^";]+)"?/i);
  return fileNameMatch?.[1] ? decodeURIComponent(fileNameMatch[1].trim()) : DEFAULT_FILE_NAME;
}

/** Keep blob URL alive long enough for the browser to start the download. */
export function triggerBrowserFileDownload(blob: Blob, fileName: string): void {
  downloadBlobInBrowser(blob, fileName);
}

async function readBlobText(blob: Blob): Promise<string> {
  if (typeof blob.text === "function") return blob.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read export response"));
    reader.readAsText(blob);
  });
}

function pickExportFileName(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const row = data as Record<string, unknown>;
  for (const key of ["fileName", "filename", "file_name"]) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return fallback;
}

function pickExportFileUrl(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const row = data as Record<string, unknown>;
  for (const key of ["fileUrl", "file_url", "url", "href", "downloadUrl", "download_url"]) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function shouldAttachBearer(url: string): boolean {
  if (!url.startsWith("http")) return true;
  try {
    const target = new URL(url, window.location.origin);
    const apiBase = getPublicApiBaseUrl().replace(/\/+$/, "");
    return target.origin === window.location.origin || url.startsWith(apiBase);
  } catch {
    return false;
  }
}

export async function resolveJsonExportPayload(
  blob: Blob
): Promise<
  | { kind: "file"; blob: Blob }
  | { kind: "url"; url: string; fileName: string }
  | { kind: "error"; message: string }
> {
  const type = (blob.type || "").toLowerCase();
  const looksLikeJson =
    type.includes("json") ||
    type.includes("text/plain") ||
    (!type.includes("sheet") && !type.includes("excel") && blob.size < 8192);

  if (!looksLikeJson) return { kind: "file", blob };

  const text = (await readBlobText(blob)).trim();
  if (!text.startsWith("{") && !text.startsWith("[")) return { kind: "file", blob };

  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (parsed.success === false) {
      return {
        kind: "error",
        message: String(parsed.message || "Export failed"),
      };
    }
    const data = (parsed.data && typeof parsed.data === "object" ? parsed.data : parsed) as Record<
      string,
      unknown
    >;
    const fileUrl = pickExportFileUrl(data);
    if (fileUrl) {
      return {
        kind: "url",
        url: resolveUploadFileUrl(fileUrl),
        fileName: pickExportFileName(data, DEFAULT_FILE_NAME),
      };
    }
    if (typeof parsed.message === "string" && parsed.message.trim() && parsed.success !== true) {
      return { kind: "error", message: parsed.message.trim() };
    }
  } catch {
    // Binary payload mis-detected as text — download as file.
  }

  return { kind: "file", blob };
}

async function downloadFromResolvedUrl(url: string, fileName: string): Promise<void> {
  const headers: Record<string, string> = {};
  if (shouldAttachBearer(url)) {
    const token = getStoredToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(url, { credentials: "include", headers });
  if (!response.ok) {
    throw new Error(`Export download failed (${response.status})`);
  }
  const blob = await response.blob();
  triggerBrowserFileDownload(blob, fileName);
}

async function readAxiosBlobErrorMessage(data: unknown): Promise<string | null> {
  if (!(data instanceof Blob)) return null;
  try {
    const text = (await readBlobText(data)).trim();
    if (!text.startsWith("{")) return text || null;
    const parsed = JSON.parse(text) as { message?: unknown };
    if (typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message.trim();
    }
  } catch {
    return null;
  }
  return null;
}

function rejectNoDataExport(message: unknown): void {
  if (!isAdminNoDataToExportMessage(message)) return;
  throw new Error(ADMIN_NO_DATA_TO_EXPORT_MESSAGE);
}

export type DownloadAdminProductsExportOptions = {
  /** When true (default), surface API no-row responses as "No data to export." */
  rejectOnNoData?: boolean;
};

export async function downloadAdminProductsExport(
  payload: Record<string, unknown>,
  options: DownloadAdminProductsExportOptions = {}
): Promise<"file"> {
  const rejectOnNoData = options.rejectOnNoData !== false;
  let response: AxiosResponse<Blob>;
  try {
    response = await api.post(ADMIN_PRODUCTS_EXPORT_PATH, payload, {
      responseType: "blob",
      timeout: EXPORT_TIMEOUT_MS,
      skipAdminActionLock: true,
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const blobMessage = await readAxiosBlobErrorMessage(error.response.data);
      if (blobMessage) {
        if (rejectOnNoData) rejectNoDataExport(blobMessage);
        throw new Error(blobMessage);
      }
    }
    throw error;
  }

  if (response.status === 404 && rejectOnNoData) {
    throw new Error(ADMIN_NO_DATA_TO_EXPORT_MESSAGE);
  }

  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Export failed (${response.status})`);
  }

  const initialBlob =
    response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: contentTypeForBlob(response.headers) });

  const resolved = await resolveJsonExportPayload(initialBlob);
  if (resolved.kind === "error") {
    if (rejectOnNoData) rejectNoDataExport(resolved.message);
    throw new Error(resolved.message);
  }
  if (resolved.kind === "url") {
    await downloadFromResolvedUrl(resolved.url, resolved.fileName);
    return "file";
  }

  const disposition = String(response.headers["content-disposition"] || "");
  const fileName = parseContentDisposition(disposition);
  const blob = resolved.blob.type
    ? resolved.blob
    : new Blob([resolved.blob], { type: contentTypeForBlob(response.headers) });
  triggerBrowserFileDownload(blob, fileName);
  return "file";
}

export function formatAdminProductsExportError(error: unknown): string {
  if (error instanceof Error && isAdminNoDataToExportMessage(error.message)) {
    return ADMIN_NO_DATA_TO_EXPORT_MESSAGE;
  }
  if (axios.isAxiosError(error)) return formatApiError(error);
  if (error instanceof Error && error.message.trim()) return error.message.trim();
  return "Export failed";
}
