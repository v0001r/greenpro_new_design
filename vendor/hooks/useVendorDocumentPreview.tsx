'use client';

import { useCallback, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import type { VendorDocumentPreviewState } from '@/components/urn/VendorDocumentPreviewModal';
import { openInNewTab, resolveUrnDocumentUrl, triggerDownloadFromUrl } from '@/lib/urnDocumentUrl';

export type VendorDocumentKind = 'pdf' | 'excel' | 'word' | 'file';

export function getVendorDocumentKind(fileName: string): VendorDocumentKind {
  const name = String(fileName || '').toLowerCase();
  if (name.endsWith('.pdf')) return 'pdf';
  if (name.endsWith('.xls') || name.endsWith('.xlsx')) return 'excel';
  if (name.endsWith('.doc') || name.endsWith('.docx')) return 'word';
  return 'file';
}

export function useVendorDocumentPreview() {
  const [documentPreview, setDocumentPreview] = useState<VendorDocumentPreviewState | null>(null);

  const closeDocumentPreview = useCallback(() => {
    setDocumentPreview((prev) => {
      prev?.revoke?.();
      return null;
    });
  }, []);

  const openDocumentPreview = useCallback((previewSource: string | File, fileName: string) => {
    const name = String(fileName || 'Document');
    const kind = getVendorDocumentKind(name);
    const isPdf = kind === 'pdf';
    const isExcel = kind === 'excel';

    if (isPdf) {
      if (previewSource instanceof File) {
        const url = URL.createObjectURL(previewSource);
        openInNewTab(url);
        window.setTimeout(() => URL.revokeObjectURL(url), 300_000);
        return;
      }
      const url = resolveUrnDocumentUrl(String(previewSource || ''));
      if (!url) return;
      openInNewTab(url);
      return;
    }

    if (isExcel) {
      if (previewSource instanceof File) {
        const blobUrl = URL.createObjectURL(previewSource);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = name;
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 120_000);
        return;
      }
      const resolved = resolveUrnDocumentUrl(String(previewSource || ''));
      if (!resolved) return;
      void triggerDownloadFromUrl(resolved, name);
      return;
    }

    if (previewSource instanceof File) {
      const url = URL.createObjectURL(previewSource);
      setDocumentPreview({
        url,
        name,
        revoke: () => URL.revokeObjectURL(url),
      });
      return;
    }
    const url = resolveUrnDocumentUrl(String(previewSource || ''));
    if (!url) return;
    setDocumentPreview({ url, name });
  }, []);

  const renderDocumentTypeBadge = useCallback(
    (fileName: string, previewSource?: string | File, interactive = true) => {
      const kind = getVendorDocumentKind(fileName);
      const isExcel = kind === 'excel';
      const label = kind === 'pdf' ? 'PDF' : kind === 'excel' ? 'EXCEL' : kind === 'word' ? 'WORD' : 'FILE';
      const iconClass =
        kind === 'pdf'
          ? 'text-red-600'
          : kind === 'excel'
            ? 'text-emerald-600'
            : kind === 'word'
              ? 'text-blue-600'
              : 'text-gray-500';
      const badge = (
        <div className="flex h-10 w-16 items-center justify-center gap-1 rounded border bg-gray-100 text-[10px] font-semibold text-gray-700">
          {isExcel ? (
            <FileSpreadsheet className={`h-3.5 w-3.5 ${iconClass}`} />
          ) : (
            <FileText className={`h-3.5 w-3.5 ${iconClass}`} />
          )}
          <span>{label}</span>
        </div>
      );
      if (!previewSource || !interactive) return badge;
      const previewLabel =
        kind === 'pdf'
          ? `Open PDF in new tab: ${fileName}`
          : kind === 'excel'
            ? `Download Excel file: ${fileName}`
            : `Preview ${fileName}`;
      const previewTitle =
        kind === 'pdf' ? 'Open PDF in new tab' : kind === 'excel' ? 'Download spreadsheet' : 'Preview document';
      return (
        <button
          type="button"
          onClick={() => openDocumentPreview(previewSource, fileName)}
          className="rounded transition-opacity hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-[#15803D]/40"
          aria-label={previewLabel}
          title={previewTitle}
        >
          {badge}
        </button>
      );
    },
    [openDocumentPreview]
  );

  return {
    documentPreview,
    closeDocumentPreview,
    openDocumentPreview,
    renderDocumentTypeBadge,
  };
}
