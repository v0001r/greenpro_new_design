/** Max upload size for summit speaker/banner/sponsor images. */
export const SUMMIT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export const SUMMIT_IMAGE_MAX_SIZE_MSG = "Image must be 5MB or smaller.";

export const SUMMIT_IMAGE_INVALID_TYPE_MSG = "Only image files are accepted.";

export const SUMMIT_IMAGE_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.gif,.bmp,.svg,.avif,image/jpeg,image/png,image/webp,image/gif,image/bmp,image/svg+xml,image/avif";

const NON_IMAGE_MIME_TYPES = new Set([
  "application/pdf",
  "application/x-pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
]);

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|svg|avif)$/i;

export function isSummitImageFile(file: File): boolean {
  const type = (file.type || "").toLowerCase();
  if (NON_IMAGE_MIME_TYPES.has(type)) return false;
  if (type.startsWith("video/") || type.startsWith("audio/")) return false;
  if (type.startsWith("image/")) return true;
  return IMAGE_EXT.test(file.name);
}

/** Returns an error message, or empty string when valid. */
export function validateSummitImageFile(file: File): string {
  if (!isSummitImageFile(file)) return SUMMIT_IMAGE_INVALID_TYPE_MSG;

  const size = file.size;
  if (!Number.isFinite(size) || size <= 0) {
    return "Invalid or empty file.";
  }
  if (size > SUMMIT_IMAGE_MAX_BYTES) {
    return SUMMIT_IMAGE_MAX_SIZE_MSG;
  }
  return "";
}
