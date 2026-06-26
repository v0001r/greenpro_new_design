import type { AxiosResponseHeaders, RawAxiosResponseHeaders } from "axios";

const DEFAULT_EXPORT_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Axios header values are loosely typed; coerce to a single MIME string for `Blob`. */
export function contentTypeForBlob(
  headers: RawAxiosResponseHeaders | AxiosResponseHeaders,
  fallback = DEFAULT_EXPORT_MIME
): string {
  const raw = headers["content-type"];
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw) && raw.length > 0 && typeof raw[0] === "string") return raw[0];
  return fallback;
}
