'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { UploadZoneShell } from '@/components/ds/upload-zone';
import { canUploadDocumentSlot, useVendorTabResubmitContext } from '@/context/VendorTabResubmitContext';

export type DropzoneAccept =
  | string[]
  | {
      mimeTypes?: readonly string[];
      extensions?: readonly string[];
    };

export type DropzoneAddFilesResult = {
  rejected: File[];
  accepted: File[];
};

export interface DropzoneProps {
  label?: string;
  description?: string;
  accept?: DropzoneAccept;
  maxFiles?: number;
  value: File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
  validateFile?: (file: File) => boolean;
  onAddFilesResult?: (result: DropzoneAddFilesResult) => void;
  rejectedFileMessage?: string;
  error?: string | null;
  accumulate?: boolean;
  enforceMaxFiles?: boolean;
  documentSlotKey?: string;
}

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

export default function Dropzone({
  label,
  description,
  accept,
  maxFiles = 1,
  value,
  onChange,
  disabled = false,
  validateFile,
  onAddFilesResult,
  rejectedFileMessage,
  error: errorProp,
  accumulate = false,
  enforceMaxFiles = false,
  documentSlotKey,
}: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [pickValidationError, setPickValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pathname = usePathname();
  const resubmitCtx = useVendorTabResubmitContext();
  const resubmitUploadBlocked =
    resubmitCtx.uploadsDisabled || !canUploadDocumentSlot(resubmitCtx, documentSlotKey);
  const effectiveDisabled = disabled || resubmitUploadBlocked;
  const isUrnDetailsPage = pathname.startsWith('/urn-details/');
  const effectiveMaxFiles =
    enforceMaxFiles || !(isUrnDetailsPage && maxFiles === 1) ? maxFiles : 10;

  const normalizedAccept = useMemo(() => normalizeAccept(accept), [accept]);

  const addFiles = useCallback(
    (files: File[]) => {
      if (effectiveDisabled) return;
      const rejected: File[] = [];
      const accepted: File[] = [];
      for (const f of files) {
        if (!fileMatches(f, normalizedAccept)) {
          rejected.push(f);
          continue;
        }
        if (validateFile && !validateFile(f)) {
          rejected.push(f);
          continue;
        }
        accepted.push(f);
      }
      if (files.length > 0) {
        onAddFilesResult?.({ rejected, accepted });
        if (rejected.length > 0 && rejectedFileMessage) {
          setPickValidationError(rejectedFileMessage);
        } else if (accepted.length > 0) {
          setPickValidationError(null);
        }
      }
      if (accepted.length === 0) return;
      const shouldReplace = !accumulate && enforceMaxFiles && maxFiles === 1;
      const next = shouldReplace
        ? accepted.slice(0, 1)
        : accumulate
          ? [...value, ...accepted]
          : effectiveMaxFiles > 1
            ? [...value, ...accepted].slice(0, effectiveMaxFiles)
            : accepted.slice(0, 1);
      onChange(next);
    },
    [
      accumulate,
      effectiveDisabled,
      effectiveMaxFiles,
      enforceMaxFiles,
      maxFiles,
      normalizedAccept,
      onChange,
      onAddFilesResult,
      rejectedFileMessage,
      validateFile,
      value,
    ]
  );

  const displayedError =
    (typeof errorProp === 'string' ? errorProp.trim() : errorProp) || pickValidationError;

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (effectiveDisabled) return;
      addFiles(Array.from(e.dataTransfer.files || []));
    },
    [addFiles, effectiveDisabled]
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
        multiple={accumulate || effectiveMaxFiles > 1}
        accept={normalizedAccept.inputAccept}
        onChange={(e) => {
          addFiles(Array.from(e.target.files || []));
          e.currentTarget.value = '';
        }}
      />
    </UploadZoneShell>
  );
}
