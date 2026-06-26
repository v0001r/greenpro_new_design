'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { UploadZoneShell } from '@/components/ds/upload-zone';
import type { DropzoneAccept } from '@/components/ui/Dropzone';
import { canUploadDocumentSlot, useVendorTabResubmitContext } from '@/context/VendorTabResubmitContext';

function normalizeAccept(accept?: DropzoneAccept) {
  if (!accept) {
    return {
      mimeTypes: [] as string[],
      extensions: [] as string[],
      inputAccept: undefined as string | undefined,
    };
  }
  if (Array.isArray(accept)) {
    return {
      mimeTypes: [],
      extensions: accept,
      inputAccept: accept.join(','),
    };
  }
  const mimeTypes = accept.mimeTypes || [];
  const extensions = accept.extensions || [];
  const inputAccept = [...mimeTypes, ...extensions].join(',') || undefined;
  return { mimeTypes, extensions, inputAccept };
}

function fileMatches(file: File, accept?: ReturnType<typeof normalizeAccept>) {
  if (!accept) return true;
  const { mimeTypes, extensions } = accept;
  if (mimeTypes.length === 0 && extensions.length === 0) return true;

  const fileName = (file.name || '').toLowerCase();
  const fileType = (file.type || '').toLowerCase();

  if (mimeTypes.length > 0) {
    if (mimeTypes.some((mt) => mt.toLowerCase() === fileType)) return true;
    if (mimeTypes.some((mt) => mt.endsWith('/*') && fileType.startsWith(mt.slice(0, -1).toLowerCase()))) {
      return true;
    }
  }

  if (extensions.length > 0) {
    return extensions.some((ext) => fileName.endsWith(ext.toLowerCase()));
  }

  return false;
}

export interface AccumulatingFileDropzoneProps {
  label?: string;
  description?: string;
  accept?: DropzoneAccept;
  disabled?: boolean;
  validateFile?: (file: File) => boolean;
  rejectedFileMessage?: string;
  error?: string | null;
  onAccept: (files: File[]) => void;
  onReject?: (files: File[]) => void;
  documentSlotKey?: string;
}

export default function AccumulatingFileDropzone({
  label,
  description,
  accept,
  disabled = false,
  validateFile,
  rejectedFileMessage,
  error: errorProp,
  onAccept,
  onReject,
  documentSlotKey,
}: AccumulatingFileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [pickValidationError, setPickValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resubmitCtx = useVendorTabResubmitContext();
  const resubmitUploadBlocked =
    resubmitCtx.uploadsDisabled || !canUploadDocumentSlot(resubmitCtx, documentSlotKey);
  const effectiveDisabled = disabled || resubmitUploadBlocked;
  const normalizedAccept = useMemo(() => normalizeAccept(accept), [accept]);

  const ingestFiles = useCallback(
    (files: File[]) => {
      if (effectiveDisabled || files.length === 0) return;

      const rejected: File[] = [];
      const accepted: File[] = [];
      for (const file of files) {
        if (!fileMatches(file, normalizedAccept)) {
          rejected.push(file);
          continue;
        }
        if (validateFile && !validateFile(file)) {
          rejected.push(file);
          continue;
        }
        accepted.push(file);
      }

      if (rejected.length > 0) {
        onReject?.(rejected);
        if (rejectedFileMessage) setPickValidationError(rejectedFileMessage);
      }
      if (accepted.length > 0) {
        setPickValidationError(null);
        onAccept(accepted);
      }
    },
    [effectiveDisabled, normalizedAccept, onAccept, onReject, rejectedFileMessage, validateFile]
  );

  const displayedError =
    (typeof errorProp === 'string' ? errorProp.trim() : errorProp) || pickValidationError;

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (effectiveDisabled) return;
      ingestFiles(Array.from(e.dataTransfer.files || []));
    },
    [effectiveDisabled, ingestFiles]
  );

  return (
    <UploadZoneShell
      label={label}
      hint={description}
      disabled={effectiveDisabled}
      isDragging={isDragging}
      error={displayedError}
      onActivate={() => fileInputRef.current?.click()}
      onBrowse={() => fileInputRef.current?.click()}
      onDragEnter={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!effectiveDisabled) setIsDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!effectiveDisabled) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
      }}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        disabled={effectiveDisabled}
        multiple
        accept={normalizedAccept.inputAccept}
        onChange={(e) => {
          ingestFiles(Array.from(e.target.files || []));
          e.currentTarget.value = '';
        }}
      />
    </UploadZoneShell>
  );
}
