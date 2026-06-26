import {
  CATEGORY_IMAGE_DIMENSION_LABEL,
  CATEGORY_IMAGE_MAX_HEIGHT,
  CATEGORY_IMAGE_MAX_WIDTH,
} from "@/lib/categoryImageValidation";

export const CERTIFIED_PRODUCT_IMAGE_ACCEPT =
  ".jpg,.jpeg,.png,image/jpeg,image/png";

export const CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG =
  "Only JPG, JPEG, or PNG images are allowed.";

const ALLOWED_MIME = new Set(["image/jpeg", "image/jpg", "image/png"]);
const ALLOWED_EXT = /\.(jpe?g|png)$/i;

async function readImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function getCertifiedProductImageFormatError(file: File): string | undefined {
  const name = file.name.trim();
  const mime = (file.type || "").toLowerCase();

  if (!mime.startsWith("image/") && !ALLOWED_EXT.test(name)) {
    return CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG;
  }
  if (mime && !ALLOWED_MIME.has(mime)) {
    return CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG;
  }
  if (name && !ALLOWED_EXT.test(name)) {
    return CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG;
  }
  return undefined;
}

/** Returns an error message, or empty string when valid. */
export async function validateCertifiedProductImageFile(file: File): Promise<string> {
  const formatErr = getCertifiedProductImageFormatError(file);
  if (formatErr) return formatErr;

  try {
    const dims = await readImageDimensions(file);
    if (dims.width < 1 || dims.height < 1) {
      return CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG;
    }
    if (dims.width > CATEGORY_IMAGE_MAX_WIDTH || dims.height > CATEGORY_IMAGE_MAX_HEIGHT) {
      return `Product image must be ${CATEGORY_IMAGE_DIMENSION_LABEL} (selected file is ${dims.width}×${dims.height}px).`;
    }
    return "";
  } catch {
    return CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG;
  }
}
