import { getPublicApiBaseUrl } from "@/lib/api";

/**
 * Stable base URL for publicly readable media (S3 website endpoint, CloudFront, or public bucket URL).
 *
 * Backend should persist uploads to S3 (or similar) and either:
 * - Return full `https://…` URLs in API responses (recommended), or
 * - Return stable paths like `/uploads/…` / `uploads/…` — then set one of these env vars so the admin UI and any public site resolve them to S3.
 *
 * Examples:
 * - `NEXT_PUBLIC_MEDIA_BASE_URL=https://my-bucket.s3.ap-south-1.amazonaws.com`
 * - `NEXT_PUBLIC_MEDIA_BASE_URL=https://d111111abcdef8.cloudfront.net`
 *
 * Aliases (first non-empty wins): `NEXT_PUBLIC_S3_PUBLIC_URL`, `NEXT_PUBLIC_ASSET_CDN_URL`,
 * `NEXT_PUBLIC_CATEGORY_IMAGE_BASE_URL` (legacy category-specific override).
 */
export function getMediaBaseUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL,
    process.env.NEXT_PUBLIC_S3_PUBLIC_URL,
    process.env.NEXT_PUBLIC_ASSET_CDN_URL,
    process.env.NEXT_PUBLIC_CATEGORY_IMAGE_BASE_URL,
  ];
  for (const raw of candidates) {
    const t = raw?.trim();
    if (t) return t.replace(/\/+$/, "");
  }
  return "";
}

/**
 * Turns API image fields into a browser-ready absolute URL.
 * Absolute http(s) strings are returned unchanged (use when API already returns S3/CloudFront URLs).
 */
export function resolveMediaUrl(raw: unknown): string {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;

  const mediaBase = getMediaBaseUrl();
  if (mediaBase) {
    const path = value.startsWith("/") ? value : `/${value}`;
    return `${mediaBase}${path}`;
  }

  const apiBase = getPublicApiBaseUrl().replace(/\/+$/, "");
  if (!apiBase) return value;

  const assetBase = apiBase.replace(/\/api$/i, "");

  if (value.startsWith("/uploads/")) return `${assetBase}${value}`;
  if (value.startsWith("uploads/")) return `${assetBase}/${value}`;
  if (value.startsWith("/standards/") || value.startsWith("standards/")) {
    const bare = value.replace(/^\/+/, "").replace(/^standards\//, "");
    const encoded = bare
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");
    return `${assetBase}/uploads/standards/${encoded}`;
  }
  if (value.startsWith("/")) return `${assetBase}${value}`;
  return `${assetBase}/uploads/${value.replace(/^\/+/, "")}`;
}
