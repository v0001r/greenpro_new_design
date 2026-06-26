export const CERTIFIED_PRODUCT_IMAGE_WIDTH = 300;
export const CERTIFIED_PRODUCT_IMAGE_HEIGHT = 300;

export const CERTIFIED_PRODUCT_IMAGE_DIMENSION_LABEL = `${CERTIFIED_PRODUCT_IMAGE_WIDTH}×${CERTIFIED_PRODUCT_IMAGE_HEIGHT} px`;

export const CERTIFIED_PRODUCT_IMAGE_ACCEPT =
  '.jpg,.jpeg,.png,image/jpeg,image/png';

export const CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG =
  'Only JPG, JPEG, or PNG images are allowed.';

export const CERTIFIED_PRODUCT_IMAGE_REQUIRED_MSG = 'Product image is required.';

export const CERTIFIED_PRODUCT_IMAGE_DIMENSION_MSG = `Product image must be exactly ${CERTIFIED_PRODUCT_IMAGE_DIMENSION_LABEL}.`;

const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const ALLOWED_EXT = /\.(jpe?g|png)$/i;

async function readImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function getCertifiedProductImageFormatError(file: File): string | undefined {
  const name = file.name.trim();
  const mime = (file.type || '').toLowerCase();

  if (!mime.startsWith('image/') && !ALLOWED_EXT.test(name)) {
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

export function getCertifiedProductImageDimensionError(
  width: number,
  height: number
): string | undefined {
  if (width < 1 || height < 1) {
    return CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG;
  }
  if (
    width !== CERTIFIED_PRODUCT_IMAGE_WIDTH ||
    height !== CERTIFIED_PRODUCT_IMAGE_HEIGHT
  ) {
    return `${CERTIFIED_PRODUCT_IMAGE_DIMENSION_MSG} (selected file is ${width}×${height}px).`;
  }
  return undefined;
}

/** Returns error message, or undefined when valid. */
export async function validateCertifiedProductImageFile(
  file: File
): Promise<string | undefined> {
  const formatErr = getCertifiedProductImageFormatError(file);
  if (formatErr) return formatErr;

  try {
    const dims = await readImageDimensions(file);
    return getCertifiedProductImageDimensionError(dims.width, dims.height);
  } catch {
    return CERTIFIED_PRODUCT_IMAGE_INVALID_TYPE_MSG;
  }
}

/** Product must have an existing stored image or a newly selected valid file. */
export function getCertifiedProductImagePresenceError(args: {
  newImageFile: File | null;
  existingImageResolvedUrl: string | null;
}): string | undefined {
  if (args.newImageFile || args.existingImageResolvedUrl) {
    return undefined;
  }
  return CERTIFIED_PRODUCT_IMAGE_REQUIRED_MSG;
}
