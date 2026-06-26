"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImageCropModal } from "@/components/summit/ImageCropModal";
import type { AdminImageCropPreset } from "@/lib/adminImageCropPresets";

type CropPreview = { src: string; fileName: string };

/**
 * Opens react-image-crop after file pick; resolves with the cropped File or null if cancelled.
 */
export function useImageCropFlow(preset: AdminImageCropPreset) {
  const [preview, setPreview] = useState<CropPreview | null>(null);
  const resolveRef = useRef<((file: File | null) => void) | null>(null);

  const closeCrop = useCallback(() => {
    setPreview((prev) => {
      if (prev?.src) URL.revokeObjectURL(prev.src);
      return null;
    });
    resolveRef.current?.(null);
    resolveRef.current = null;
  }, []);

  const requestCrop = useCallback((file: File): Promise<File | null> => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setPreview((prev) => {
        if (prev?.src) URL.revokeObjectURL(prev.src);
        return { src: URL.createObjectURL(file), fileName: file.name };
      });
    });
  }, []);

  const handleComplete = useCallback((file: File) => {
    setPreview((prev) => {
      if (prev?.src) URL.revokeObjectURL(prev.src);
      return null;
    });
    resolveRef.current?.(file);
    resolveRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (preview?.src) URL.revokeObjectURL(preview.src);
    };
  }, [preview?.src]);

  const cropModal = preview ? (
    <ImageCropModal
      open
      imageSrc={preview.src}
      fileName={preview.fileName}
      aspect={preset.aspect}
      outputWidth={preset.outputWidth}
      outputHeight={preset.outputHeight}
      onClose={closeCrop}
      onComplete={handleComplete}
    />
  ) : null;

  return { requestCrop, closeCrop, cropModal, dimensionLabel: preset.dimensionLabel };
}
