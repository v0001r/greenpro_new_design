import { getPublicApiBaseUrl, resolveClientApiUrl } from "@/lib/api";

function coercePaymentFileRef(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object") return "";
  const o = value as Record<string, unknown>;
  for (const key of ["url", "href", "path", "location", "fileUrl", "file_url", "key"]) {
    const nested = o[key];
    if (typeof nested === "string" && nested.trim()) return nested.trim();
  }
  return "";
}

/** First non-empty string field from a payment row (camelCase + snake_case). */
export function pickPaymentFileRef(
  row: Record<string, unknown>,
  keys: readonly string[]
): string {
  for (const key of keys) {
    const ref = coercePaymentFileRef(row[key]);
    if (ref) return ref;
  }
  return "";
}

export const PAYMENT_FILE_FIELD_KEYS = {
  proposal: [
    "proposalFile",
    "proposal_file",
    "proposalFileDetails",
    "proposal_file_details",
    "proposalFileName",
    "proposal_file_name",
  ],
  tds: ["tdsFile", "tds_file", "tdsFileUpload", "tds_file_upload", "tdsDocument", "tds_document"],
  cheque: [
    "chequeOrDdFile",
    "cheque_or_dd_file",
    "chequeOrDdImage",
    "cheque_or_dd_image",
    "paymentChequeImage",
    "payment_cheque_image",
  ],
} as const;

function normalizeUploadFileRef(raw: string): string {
  let s = raw.trim().replace(/\\/g, "/");
  if (!s) return "";

  // `/https://cdn...` from API
  s = s.replace(/^\/+(?=https?:\/)/i, "");

  // `https:/host/...` (single slash after scheme)
  s = s.replace(/^(https?):\/(?!\/)/i, "$1://");

  if (s.startsWith("//")) {
    s = `https:${s}`;
  }

  return s;
}

/** Prefer CDN / uploads URL when a value was double-prefixed with the API host. */
function preferEmbeddedAbsoluteUrl(s: string): string {
  // `https://api.example.com/https://cdn.../file.pdf`
  const afterApiHost = s.replace(/^https?:\/\/[^/]+\/(?=https?:\/\/)/i, "");
  if (afterApiHost !== s) return afterApiHost.replace(/\/+$/, "");

  const urls: string[] = [];
  const re = /https?:\/\/[^\s"'<>]+/gi;
  let m: RegExpExecArray | null = re.exec(s);
  while (m) {
    urls.push(m[0]);
    m = re.exec(s);
  }

  if (urls.length === 0) return s;

  const apiBase = getPublicApiBaseUrl().replace(/\/+$/, "");
  const isDoublePrefixed =
    /^https?:\/\/[^/]+\/https?:\/\//i.test(s) ||
    (apiBase && s.startsWith(apiBase) && urls.length > 1);

  if (!isDoublePrefixed && urls.length === 1 && /^https?:\/\//i.test(s)) {
    return s;
  }

  const cdn = urls.find((u) => /cloudfront\.net|amazonaws\.com|\/uploads\//i.test(u));
  if (cdn) return cdn.replace(/\/+$/, "");

  if (urls.length > 1) return urls[urls.length - 1]!.replace(/\/+$/, "");

  return s;
}

/**
 * Payment / upload file refs from API: use full CDN URLs as-is; resolve relative paths via API base.
 */
export function resolveUploadFileUrl(raw: string): string {
  let trimmed = normalizeUploadFileRef(raw);
  if (!trimmed) return "";

  trimmed = preferEmbeddedAbsoluteUrl(trimmed);

  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  if (/^[a-z0-9.-]+\.(cloudfront\.net|amazonaws\.com)\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return resolveClientApiUrl(trimmed.startsWith("/") ? trimmed : `/${trimmed}`);
}
