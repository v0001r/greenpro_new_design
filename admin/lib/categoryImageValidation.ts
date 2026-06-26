/** Maximum allowed pixel dimensions for category images (add & edit). */
export const CATEGORY_IMAGE_MAX_WIDTH = 300;
export const CATEGORY_IMAGE_MAX_HEIGHT = 300;

export const CATEGORY_IMAGE_DIMENSION_LABEL = `up to ${CATEGORY_IMAGE_MAX_WIDTH}×${CATEGORY_IMAGE_MAX_HEIGHT} px`;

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

/** Returns an error message, or empty string when valid. No client-side file size cap. */
export async function validateCategoryImageFile(file: File): Promise<string> {
  if (!file.type || !file.type.startsWith("image/")) {
    return "Only images are allowed.";
  }
  try {
    const dims = await readImageDimensions(file);
    if (dims.width < 1 || dims.height < 1) {
      return "Only images are allowed.";
    }
    if (
      dims.width > CATEGORY_IMAGE_MAX_WIDTH ||
      dims.height > CATEGORY_IMAGE_MAX_HEIGHT
    ) {
      return `Category image must be ${CATEGORY_IMAGE_DIMENSION_LABEL} (selected file is ${dims.width}×${dims.height}px).`;
    }
    return "";
  } catch {
    return "Only images are allowed.";
  }
}
