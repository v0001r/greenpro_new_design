'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { UploadZoneShell } from '@/components/ds/upload-zone';
import { VENDOR_FIELD_ERROR_TEXT_SM } from '@/lib/vendorFieldErrorTextClass';
import { buildVendorDocumentViewUrl } from '@/lib/urnDocumentUrl';
import {
  STANDARD_DOCUMENT_USER_MESSAGE,
  isStandardDocumentFileAllowed,
} from '@/lib/standardDocumentUpload';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Human size for validation messages: whole KB / clean MB (no "500.0 KB"). */
function formatSizeForLimitMessage(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  const mb = bytes / (1024 * 1024);
  const rounded = Math.round(mb * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded} MB` : `${rounded.toFixed(1)} MB`;
}

function maxSizeExceededMessage(
  maxBytes: number,
  selectedBytes: number,
  kind: 'image' | 'pdf' | 'jpegOrPdf' | 'companyLogo'
): string {
  const limit = formatSizeForLimitMessage(maxBytes);
  const selected = formatSizeForLimitMessage(selectedBytes);
  const noun = kind === 'image' || kind === 'companyLogo' ? 'image size' : 'file size';
  return `Max allowed ${noun} is ${limit} (selected ${selected}).`;
}

/** Company logo: JPEG or PNG only (by MIME + extension); rejects WebP/GIF/etc. even if renamed. */
export function isCompanyLogoImageFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const mime = (file.type || "").toLowerCase();

  const jpegExt = name.endsWith(".jpg") || name.endsWith(".jpeg");
  const pngExt = name.endsWith(".png");
  if (!jpegExt && !pngExt) return false;

  if (
    mime === "image/webp" ||
    mime === "image/gif" ||
    mime === "image/svg+xml" ||
    mime === "image/bmp" ||
    mime === "image/tiff" ||
    mime === "image/heic" ||
    mime === "image/heif" ||
    mime === "application/pdf"
  ) {
    return false;
  }

  if (jpegExt) {
    return (
      mime === "" ||
      mime === "application/octet-stream" ||
      mime === "image/jpeg" ||
      mime === "image/jpg" ||
      mime === "image/pjpeg"
    );
  }
  return mime === "" || mime === "application/octet-stream" || mime === "image/png";
}

function isNonImageDocumentFile(file: File | null, href: string | null): boolean {
  if (file) {
    const name = file.name.toLowerCase();
    if (file.type === 'application/pdf' || name.endsWith('.pdf')) return true;
    if (name.endsWith('.xls') || name.endsWith('.xlsx')) return true;
    return false;
  }
  return Boolean(href && /\.(pdf|xlsx?)(\?|#|$)/i.test(href));
}

export type ProfileDropzoneUploadProps = {
  label: string;
  /** e.g. "image/*" or "application/pdf,.pdf" */
  accept: string;
  maxBytes: number;
  kind: 'image' | 'pdf' | 'jpegOrPdf' | 'companyLogo';
  file: File | null;
  onFileChange: (file: File | null) => void;
  /** URL from server when a file is already stored */
  existingUrl: string | null;
  /** User chose Remove on an existing server asset */
  removedExisting: boolean;
  onRemoveExisting: () => void;
  error?: string;
  disabled?: boolean;
  onPickRejected?: (message: string) => void;
  /** Short helper text under the label (e.g. policy for GST uploads). */
  description?: string;
  /** When false, user can only Replace — not clear the slot (default true). */
  allowRemove?: boolean;
};

export function ProfileDropzoneUpload({
  label,
  accept,
  maxBytes,
  kind,
  file,
  onFileChange,
  existingUrl,
  removedExisting,
  onRemoveExisting,
  error,
  disabled,
  onPickRejected,
  description,
  allowRemove = true,
}: ProfileDropzoneUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [serverPreviewAsPdf, setServerPreviewAsPdf] = useState(false);

  useEffect(() => {
    if (!file) {
      setBlobUrl(null);
      return;
    }
    const u = URL.createObjectURL(file);
    setBlobUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  useEffect(() => {
    setServerPreviewAsPdf(false);
  }, [existingUrl, removedExisting, file]);

  const serverPreview = useMemo(() => {
    if (!existingUrl || removedExisting) return null;
    if (typeof window === 'undefined') return existingUrl;
    return buildVendorDocumentViewUrl(existingUrl) || existingUrl;
  }, [existingUrl, removedExisting]);
  const showFilled = Boolean(blobUrl || serverPreview);
  const previewHref = blobUrl || serverPreview;

  const previewIsPdf =
    kind === 'pdf' ||
    serverPreviewAsPdf ||
    (kind === 'jpegOrPdf' && isNonImageDocumentFile(file, previewHref));

  const openPicker = useCallback(() => {
    if (disabled) return;
    inputRef.current?.click();
  }, [disabled]);

  const applyValidatedFile = useCallback(
    (picked: File) => {
      if (picked.size > maxBytes) {
        onPickRejected?.(maxSizeExceededMessage(maxBytes, picked.size, kind));
        return;
      }
      if (kind === 'image' && !picked.type.startsWith('image/')) {
        onPickRejected?.('Please choose an image file (PNG, JPG, etc.).');
        return;
      }
      if (kind === 'companyLogo' && !isCompanyLogoImageFile(picked)) {
        onPickRejected?.('Only .jpg, .jpeg, or .png images are allowed.');
        return;
      }
      if (kind === 'pdf' && picked.type !== 'application/pdf' && !picked.name.toLowerCase().endsWith('.pdf')) {
        onPickRejected?.('Please choose a PDF file.');
        return;
      }
      if (kind === 'jpegOrPdf' && !isStandardDocumentFileAllowed(picked)) {
        onPickRejected?.(STANDARD_DOCUMENT_USER_MESSAGE);
        return;
      }
      onFileChange(picked);
    },
    [kind, maxBytes, onFileChange, onPickRejected]
  );

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const picked = e.target.files?.[0];
      e.target.value = '';
      if (!picked) return;
      applyValidatedFile(picked);
    },
    [applyValidatedFile]
  );

  const handleRemove = useCallback(() => {
    onFileChange(null);
    if (serverPreview) onRemoveExisting();
  }, [onFileChange, onRemoveExisting, serverPreview]);

  const displayName = file?.name ?? (serverPreview ? serverPreview.split('/').pop()?.split('?')[0] ?? 'File' : '');
  const displaySize = file ? formatFileSize(file.size) : '';

  return (
    <div className="w-full">
      <UploadZoneShell
        label={`${label} *`}
        hint={description}
        disabled={disabled}
        error={error}
        onActivate={openPicker}
        onBrowse={openPicker}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (disabled) return;
          const dropped = e.dataTransfer.files?.[0];
          if (!dropped) return;
          applyValidatedFile(dropped);
        }}
        className={showFilled ? 'hidden' : undefined}
      >
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={false}
          className="hidden"
          onChange={onInputChange}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
        />
      </UploadZoneShell>

      {showFilled ? (
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">
            {label} <span className="text-destructive">*</span>
          </p>
          <div
            className={`relative flex h-[180px] flex-col overflow-hidden rounded-lg border-2 border-dashed border-primary/30 bg-surface-muted/40 transition-colors ${
              error ? 'border-destructive/40' : ''
            } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
          >
            {!previewIsPdf ? (
              <div className="flex min-h-0 w-full flex-1 items-center justify-center px-2 pt-10 pb-2">
                {previewHref ? (
                  <a
                    href={previewHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-h-full max-w-full items-center justify-center rounded-lg outline-none ring-offset-2 transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label="Open image in new tab"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- blob + arbitrary API URLs */}
                    <img
                      src={previewHref}
                      alt=""
                      className="max-h-[120px] w-auto max-w-full rounded-lg object-contain shadow-sm sm:max-h-[128px]"
                      onError={() => {
                        if (!file && kind === 'jpegOrPdf') setServerPreviewAsPdf(true);
                      }}
                    />
                  </a>
                ) : null}
              </div>
            ) : (
              <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-2 px-2 pt-10 pb-2 text-center">
                {previewHref ? (
                  <a
                    href={previewHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex max-w-full flex-col items-center justify-center gap-2 rounded-lg outline-none ring-offset-2 transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label="Open PDF in new tab"
                  >
                    <FileText className="h-14 w-14 text-destructive" strokeWidth={1.25} aria-hidden />
                    <span className="text-sm font-bold text-foreground">Document</span>
                    <span className="max-w-[280px] truncate text-sm font-medium text-foreground" title={displayName}>
                      {displayName}
                    </span>
                    {displaySize ? <span className="text-xs text-muted-foreground">{displaySize}</span> : null}
                  </a>
                ) : null}
              </div>
            )}
            <div className="pointer-events-none absolute right-2 top-2 z-30 sm:right-3 sm:top-3">
              <div className="pointer-events-auto flex shrink-0 items-center gap-2 text-xs sm:gap-3 sm:text-sm">
                {allowRemove ? (
                  <button
                    type="button"
                    onClick={handleRemove}
                    className="font-medium text-destructive underline underline-offset-2 hover:text-destructive/80"
                  >
                    Remove
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={openPicker}
                  className="font-medium text-primary underline underline-offset-2 hover:text-primary/80"
                >
                  Replace
                </button>
              </div>
            </div>
          </div>
          {error ? (
            <p className={VENDOR_FIELD_ERROR_TEXT_SM} role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
