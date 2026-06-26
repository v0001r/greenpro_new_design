'use client';

import { X } from 'lucide-react';
import { isPdfFileName, isPreviewableImageFileName } from '@/lib/urnDocumentUrl';

export type VendorDocumentPreviewState = {
  url: string;
  name: string;
  revoke?: () => void;
};

type VendorDocumentPreviewModalProps = {
  preview: VendorDocumentPreviewState | null;
  onClose: () => void;
};

export function VendorDocumentPreviewModal({ preview, onClose }: VendorDocumentPreviewModalProps) {
  if (!preview?.url) return null;

  const { url, name } = preview;
  const isPdf = isPdfFileName(name) || url.toLowerCase().includes('.pdf');
  const isImage = isPreviewableImageFileName(name);

  const handleClose = () => {
    preview.revoke?.();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${name}`}
      onClick={handleClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <h3 className="truncate pr-4 text-sm font-semibold text-gray-800">Preview: {name}</h3>
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800"
            aria-label="Close preview"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-[320px] flex-1 overflow-auto bg-gray-50 p-4">
          {isPdf ? (
            <iframe src={url} title={name} className="h-[70vh] w-full rounded border border-gray-200 bg-white" />
          ) : isImage ? (
            <img
              src={url}
              alt={name}
              className="mx-auto max-h-[70vh] max-w-full rounded border border-gray-200 object-contain"
            />
          ) : (
            <div className="flex h-[40vh] flex-col items-center justify-center gap-3 text-center text-sm text-gray-600">
              <p>Preview is available for PDF files in the browser.</p>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#15803D] hover:underline"
              >
                Open file in new tab
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
