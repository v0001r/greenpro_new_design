import { type PixelCrop } from "react-image-crop";

export async function getCroppedImageBlob(
  image: HTMLImageElement,
  crop: PixelCrop,
  mimeType = "image/jpeg",
  quality = 0.92,
  outputSize?: { width: number; height: number }
): Promise<Blob> {
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;

  const sourceX = Math.max(0, Math.round(crop.x * scaleX));
  const sourceY = Math.max(0, Math.round(crop.y * scaleY));
  const sourceWidth = Math.min(
    Math.round(crop.width * scaleX),
    image.naturalWidth - sourceX
  );
  const sourceHeight = Math.min(
    Math.round(crop.height * scaleY),
    image.naturalHeight - sourceY
  );

  if (sourceWidth <= 0 || sourceHeight <= 0) {
    throw new Error("Invalid crop area");
  }

  const outWidth = outputSize?.width ?? sourceWidth;
  const outHeight = outputSize?.height ?? sourceHeight;

  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = outHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    outWidth,
    outHeight
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Failed to crop image"))),
      mimeType,
      quality
    );
  });
}
