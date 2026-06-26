"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactCrop, {
  type Crop,
  type PixelCrop,
  centerCrop,
  convertToPixelCrop,
  makeAspectCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/Button";
import { getCroppedImageBlob } from "@/lib/imageCropUtils";

type ImageCropModalProps = {
  open: boolean;
  imageSrc: string;
  fileName?: string;
  aspect?: number;
  /** Resize cropped output to exact pixel dimensions (e.g. 1170×490 banners). */
  outputWidth?: number;
  outputHeight?: number;
  onClose: () => void;
  onComplete: (file: File) => void;
};

function buildInitialCrop(mediaWidth: number, mediaHeight: number, aspect?: number): Crop {
  if (aspect) {
    return centerCrop(
      makeAspectCrop({ unit: "%", width: 90 }, aspect, mediaWidth, mediaHeight),
      mediaWidth,
      mediaHeight
    );
  }
  return centerCrop({ unit: "%", width: 90, height: 90 }, mediaWidth, mediaHeight);
}

export function ImageCropModal({
  open,
  imageSrc,
  fileName,
  aspect,
  outputWidth,
  outputHeight,
  onClose,
  onComplete,
}: ImageCropModalProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCrop(undefined);
    setCompletedCrop(undefined);
    setBusy(false);
  }, [open, imageSrc]);

  const onImageLoad = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      const { width, height } = e.currentTarget;
      const initialCrop = buildInitialCrop(width, height, aspect);
      setCrop(initialCrop);
      setCompletedCrop(convertToPixelCrop(initialCrop, width, height));
    },
    [aspect]
  );

  const handleApply = async () => {
    const img = imgRef.current;
    if (!img || !crop?.width || !crop?.height) return;

    const pixelCrop = completedCrop ?? convertToPixelCrop(crop, img.width, img.height);
    if (!pixelCrop.width || !pixelCrop.height) return;

    setBusy(true);
    try {
      const outputSize =
        outputWidth && outputHeight ? { width: outputWidth, height: outputHeight } : undefined;
      const blob = await getCroppedImageBlob(img, pixelCrop, "image/jpeg", 0.92, outputSize);
      const ext = blob.type === "image/png" ? "png" : "jpg";
      const baseName = fileName?.replace(/\.[^.]+$/, "") ?? "cropped-image";
      onComplete(new File([blob], `${baseName}.${ext}`, { type: blob.type }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Crop image</DialogTitle>
          {outputWidth && outputHeight ? (
            <p className="text-sm text-gray-500">
              Crop to {outputWidth} × {outputHeight} px. Drag the frame to choose the visible area.
            </p>
          ) : aspect ? (
            <p className="text-sm text-gray-500">Drag the frame to choose the visible area.</p>
          ) : null}
        </DialogHeader>
        <div className="max-h-[60vh] overflow-auto rounded-lg bg-gray-50 p-2 dark:bg-gray-900/50">
          {imageSrc ? (
            <div className="flex justify-center">
              <ReactCrop
                crop={crop}
                aspect={aspect}
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={(pixelCrop) => setCompletedCrop(pixelCrop)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  src={imageSrc}
                  alt="Crop preview"
                  onLoad={onImageLoad}
                  className="block max-h-[50vh] max-w-full"
                />
              </ReactCrop>
            </div>
          ) : null}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void handleApply()} disabled={busy || !crop?.width || !crop?.height}>
            {busy ? "Applying…" : "Apply crop"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
