const PLACEHOLDER_VALUES = new Set(["string", "null", "undefined", "none", "n/a", "-"]);

const IMAGE_EXTENSION_RE = /\.(jpe?g|png|webp|gif|bmp|svg|avif)$/i;

/**
 * Filters junk API placeholders (e.g. literal `"string"`) and paths that cannot be real images.
 * Returns empty string when the value should not be treated as a stored image.
 */
export function normalizeStoredProductImagePath(raw: unknown): string {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  if (PLACEHOLDER_VALUES.has(value.toLowerCase())) return "";

  if (/^https?:\/\//i.test(value)) {
    try {
      const pathname = new URL(value).pathname;
      const basename = pathname.split("/").filter(Boolean).pop() ?? "";
      if (basename && !IMAGE_EXTENSION_RE.test(basename)) return "";
    } catch {
      return "";
    }
    return value;
  }

  const basename = value.replace(/\\/g, "/").split("/").filter(Boolean).pop() ?? "";
  if (!basename) return "";
  if (!IMAGE_EXTENSION_RE.test(basename)) return "";

  return value;
}
