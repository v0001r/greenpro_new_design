const MANUFACTURER_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const ALLOWED_MIME = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

const ALLOWED_EXT = /\.(jpe?g|png|webp)$/i;

export const MANUFACTURER_IMAGE_ACCEPT =
  ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

export const MANUFACTURER_IMAGE_INVALID_TYPE_MSG =
  "Only JPG, PNG or WEBP images are allowed (no PDF, Excel, or other files).";

export const MANUFACTURER_IMAGE_MAX_SIZE_MSG = "Maximum image size is 5MB.";

/** Verified manufacturer edit: must keep or replace the image (not save with none). */
export const MANUFACTURER_IMAGE_REQUIRED_MSG = "Manufacturer image is required.";

export function getVerifiedManufacturerImagePresenceError(args: {
  newImageFile: File | null;
  removeExistingImage: boolean;
  existingImageResolvedUrl: string | null;
}): string | undefined {
  const has =
    Boolean(args.newImageFile) ||
    Boolean(args.existingImageResolvedUrl && !args.removeExistingImage);
  if (has) return undefined;
  return MANUFACTURER_IMAGE_REQUIRED_MSG;
}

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

/** Returns error message, or undefined when valid. */
export async function validateManufacturerImageFile(
  file: File
): Promise<string | undefined> {
  const name = file.name.trim();
  const mime = (file.type || "").toLowerCase();

  if (!mime.startsWith("image/") && !ALLOWED_EXT.test(name)) {
    return MANUFACTURER_IMAGE_INVALID_TYPE_MSG;
  }
  if (mime && !ALLOWED_MIME.has(mime)) {
    return MANUFACTURER_IMAGE_INVALID_TYPE_MSG;
  }
  if (name && !ALLOWED_EXT.test(name)) {
    return MANUFACTURER_IMAGE_INVALID_TYPE_MSG;
  }
  if (file.size > MANUFACTURER_IMAGE_MAX_BYTES) {
    return MANUFACTURER_IMAGE_MAX_SIZE_MSG;
  }

  try {
    const dims = await readImageDimensions(file);
    if (dims.width < 1 || dims.height < 1) {
      return MANUFACTURER_IMAGE_INVALID_TYPE_MSG;
    }
    return undefined;
  } catch {
    return MANUFACTURER_IMAGE_INVALID_TYPE_MSG;
  }
}
