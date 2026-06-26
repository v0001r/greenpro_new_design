"use client";

import { useRef, useState } from "react";
import { FiFileText, FiUploadCloud } from "react-icons/fi";
import { cn } from "@/lib/cn";
import { ImageCropModal } from "@/components/summit/ImageCropModal";
import { validateStandardPdfFile } from "@/lib/standardPdfValidation";
import { STANDARD_DOCUMENT_USER_MESSAGE } from "@/lib/standardDocumentUpload";
import { validateSummitImageFile } from "@/lib/summitImageValidation";

type FileDropProps = {
  accept?: string;
  value?: string;
  fileName?: string;
  onChange: (url: string | undefined, name?: string) => void;
  /** When set, uploads via API instead of embedding base64 in form state. */
  onUpload?: (file: File) => Promise<{ url: string; fileName?: string }>;
  /** Receive cropped binary for multipart forms; preview still flows through `onChange`. */
  onCroppedFile?: (file: File | null) => void;
  /** Extra cleanup when the user removes the image (e.g. clear server-side asset flags). */
  onRemove?: () => void;
  variant?: "image" | "file";
  label?: string;
  disabled?: boolean;
  id?: string;
  /** Fixed aspect ratio for image crop (e.g. 1170 / 490). Omit for free-form crop. */
  cropAspect?: number;
  /** Export cropped image at exact pixel size when both are set. */
  cropOutputWidth?: number;
  cropOutputHeight?: number;
  /** Return an error message when the file is invalid, or null when valid. */
  validateFile?: (file: File) => string | null;
  onFileRejected?: (message: string) => void;
  onFileAccepted?: () => void;
  invalid?: boolean;
};

function pdfDisplayLabel(fileName?: string): string {
  if (!fileName?.trim()) return "PDF";
  const trimmed = fileName.replace(/\.pdf$/i, "").trim();
  return trimmed || "PDF";
}

function isImageFile(file: File): boolean {
  if (file.type.startsWith("image/")) return true;
  return /\.(jpe?g|png|gif|webp|bmp|svg|avif)$/i.test(file.name);
}

function acceptsPdfOnly(accept?: string): boolean {
  if (!accept?.trim()) return false;
  const normalized = accept.toLowerCase();
  return normalized.includes("pdf") && !normalized.includes("*");
}

export function FileDrop({
  accept,
  value,
  fileName,
  onChange,
  onUpload,
  onCroppedFile,
  onRemove,
  variant = "image",
  label,
  disabled = false,
  id,
  cropAspect,
  cropOutputWidth,
  cropOutputHeight,
  validateFile,
  onFileRejected,
  onFileAccepted,
  invalid = false,
}: FileDropProps) {
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cropPreview, setCropPreview] = useState<{ src: string; fileName: string } | null>(null);

  const closeCrop = () => {
    if (cropPreview?.src) URL.revokeObjectURL(cropPreview.src);
    setCropPreview(null);
    if (ref.current) ref.current.value = "";
  };

  const processFile = async (f: File) => {
    if (onUpload) {
      setBusy(true);
      try {
        const res = await onUpload(f);
        onChange(res.url, res.fileName ?? f.name);
      } catch (err) {
        const message =
          err instanceof Error && err.message.trim() ? err.message.trim() : "Upload failed.";
        onFileRejected?.(message);
      } finally {
        setBusy(false);
        if (ref.current) ref.current.value = "";
      }
      return;
    }
    onCroppedFile?.(f);
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string, f.name);
    reader.readAsDataURL(f);
  };

  const handleFile = async (f?: File) => {
    if (!f || disabled || busy) return;

    const pdfOnly = variant === "file" && acceptsPdfOnly(accept);
    const imageOnly = variant === "image";
    const runValidation =
      validateFile ??
      (pdfOnly
        ? (file) => validateStandardPdfFile(file) || null
        : imageOnly
          ? (file) => validateSummitImageFile(file) || null
          : undefined);
    if (runValidation) {
      const validationError = runValidation(f);
      if (validationError) {
        onFileRejected?.(validationError);
        if (ref.current) ref.current.value = "";
        return;
      }
      onFileAccepted?.();
    } else if (pdfOnly && isImageFile(f)) {
      onFileRejected?.(STANDARD_DOCUMENT_USER_MESSAGE);
      if (ref.current) ref.current.value = "";
      return;
    } else if (imageOnly && !isImageFile(f)) {
      onFileRejected?.("Only image files are accepted.");
      if (ref.current) ref.current.value = "";
      return;
    }

    if (imageOnly) {
      setCropPreview({ src: URL.createObjectURL(f), fileName: f.name });
      return;
    }

    await processFile(f);
  };

  const handleCropComplete = async (file: File) => {
    closeCrop();
    await processFile(file);
  };

  const handleRemoveFile = () => {
    onRemove?.();
    onCroppedFile?.(null);
    onChange(undefined, undefined);
    if (ref.current) ref.current.value = "";
  };

  const openPdfInNewTab = () => {
    if (!value) return;
    const newTab = window.open(value, "_blank", "noopener,noreferrer");
    if (newTab) newTab.opener = null;
  };

  const hasPdf = variant === "file" && Boolean(value);
  const hasImage = variant === "image" && Boolean(value);
  const pdfLabel = pdfDisplayLabel(fileName);

  const dashedDropClass = (active: boolean) =>
    cn(
      "relative h-30 w-full rounded-md border-2 border-dashed bg-[#f2f2f2] transition-colors dark:bg-gray-900/60",
      invalid
        ? "border-red-500 bg-red-50/40 hover:bg-red-50/60 dark:border-red-500 dark:bg-red-950/20"
        : "border-[#5b9bd5] hover:bg-[#ececec] dark:hover:bg-gray-900",
      drag && active && !invalid && "border-[#1976d2] bg-[#ececec] dark:bg-gray-900",
      (disabled || busy) && "pointer-events-none opacity-60"
    );

  const openImageInNewTab = () => {
    if (!value) return;
    const newTab = window.open(value, "_blank", "noopener,noreferrer");
    if (newTab) newTab.opener = null;
  };

  return (
    <div>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled || busy}
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {variant === "file" ? (
        <div className="space-y-2">
          <div
            className={dashedDropClass(!hasPdf)}
            onDragOver={
              !hasPdf && !disabled && !busy
                ? (e) => {
                    e.preventDefault();
                    setDrag(true);
                  }
                : undefined
            }
            onDragLeave={!hasPdf ? () => setDrag(false) : undefined}
            onDrop={
              !hasPdf && !disabled && !busy
                ? (e) => {
                    e.preventDefault();
                    setDrag(false);
                    void handleFile(e.dataTransfer.files?.[0]);
                  }
                : undefined
            }
          >
            <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
              {hasPdf ? (
                <button
                  type="button"
                  onClick={openPdfInNewTab}
                  disabled={disabled || busy}
                  className="flex max-w-full flex-col items-center rounded-md px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1976d2]/60 disabled:cursor-not-allowed"
                  aria-label="View uploaded pdf"
                >
                  <span className="mx-auto flex flex-col items-center justify-center">
                    <FiFileText size={34} className="text-red-500" />
                    <span className="mt-1 text-xl font-bold leading-none text-gray-800 dark:text-gray-100">
                      PDF
                    </span>
                  </span>
                  <p className="mt-1 max-w-full break-words px-1 text-center text-sm font-medium text-gray-900 [overflow-wrap:anywhere] dark:text-gray-100">
                    {pdfLabel}
                  </p>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => ref.current?.click()}
                  disabled={disabled || busy}
                  className="rounded-md px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1976d2]/60 disabled:cursor-not-allowed"
                  aria-label={label || "Upload pdf"}
                >
                  <FiUploadCloud size={42} className="text-[#1976d2]" />
                  <p className="mt-2 text-lg font-semibold text-[#1976d2]">
                    {busy ? "Uploading…" : "Upload"}
                  </p>
                </button>
              )}
            </div>
            {hasPdf ? (
              <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveFile();
                  }}
                  disabled={disabled || busy}
                  className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400 dark:hover:text-red-300"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    ref.current?.click();
                  }}
                  disabled={disabled || busy}
                  className="text-xs font-medium text-[#1976d2] underline underline-offset-2 transition-colors hover:text-[#145fb1] disabled:cursor-not-allowed disabled:opacity-60 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Replace
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div
            id={id}
            className={dashedDropClass(!hasImage)}
            onClick={() => {
              if (disabled || busy) return;
              if (hasImage) {
                openImageInNewTab();
                return;
              }
              ref.current?.click();
            }}
            onDragOver={
              !hasImage && !disabled && !busy
                ? (e) => {
                    e.preventDefault();
                    setDrag(true);
                  }
                : undefined
            }
            onDragLeave={!hasImage ? () => setDrag(false) : undefined}
            onDrop={
              !hasImage && !disabled && !busy
                ? (e) => {
                    e.preventDefault();
                    setDrag(false);
                    void handleFile(e.dataTransfer.files?.[0]);
                  }
                : undefined
            }
            role="button"
            tabIndex={disabled || busy ? -1 : 0}
            onKeyDown={(e) => {
              if (disabled || busy) return;
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              if (hasImage) {
                openImageInNewTab();
                return;
              }
              ref.current?.click();
            }}
            aria-label={hasImage ? "Open image preview in new tab" : label || "Upload image"}
          >
            <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
              {hasImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={value}
                  src={value}
                  alt=""
                  className="max-h-[84px] max-w-full object-contain"
                />
              ) : (
                <>
                  <FiUploadCloud size={32} className="text-[#1976d2]" />
                  <p className="mt-1 text-base font-semibold text-[#1976d2]">
                    {busy ? "Uploading…" : "Upload"}
                  </p>
                </>
              )}
            </div>
            {hasImage ? (
              <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveFile();
                  }}
                  disabled={disabled || busy}
                  className="text-xs font-medium text-red-600 underline underline-offset-2 transition-colors hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400 dark:hover:text-red-300"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    ref.current?.click();
                  }}
                  disabled={disabled || busy}
                  className="text-xs font-medium text-[#1976d2] underline underline-offset-2 transition-colors hover:text-[#145fb1] disabled:cursor-not-allowed disabled:opacity-60 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Replace
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {cropPreview ? (
        <ImageCropModal
          open
          imageSrc={cropPreview.src}
          fileName={cropPreview.fileName}
          aspect={cropAspect}
          outputWidth={cropOutputWidth}
          outputHeight={cropOutputHeight}
          onClose={closeCrop}
          onComplete={(file) => void handleCropComplete(file)}
        />
      ) : null}
    </div>
  );
}
