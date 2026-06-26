'use client';

import { useEffect, useState } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import {
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from '@/lib/filterButtonStyles';
import type { CertificatePlantOption } from '@/lib/vendorCertifiedCertificateDownload';

export type CertificatePlantDownloadModalProps = {
  open: boolean;
  eoiNumber: string;
  productName: string;
  plants: CertificatePlantOption[];
  loading?: boolean;
  loadError?: string | null;
  downloadingPlantKey?: string | null;
  downloadingAll?: boolean;
  onClose: () => void;
  onDownloadPlant: (plant: CertificatePlantOption) => void;
  onDownloadAll: () => void;
};

export function CertificatePlantDownloadModal({
  open,
  eoiNumber,
  productName,
  plants,
  loading = false,
  loadError = null,
  downloadingPlantKey = null,
  downloadingAll = false,
  onClose,
  onDownloadPlant,
  onDownloadAll,
}: CertificatePlantDownloadModalProps) {
  const [mounted, setMounted] = useState(false);
  const busy = loading || downloadingAll || downloadingPlantKey != null;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onClose]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3"
      role="presentation"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="certificate-plant-download-title"
        className={cn(
          'flex w-full min-w-0 max-w-lg flex-col rounded-xl border border-gray-200 bg-white text-gray-900 shadow-xl',
          'dark:border-gray-200 dark:bg-white dark:text-gray-900',
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="min-w-0">
            <h2 id="certificate-plant-download-title" className="text-lg font-bold tracking-tight">
              Download certificate
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {productName || 'Certified product'}
              {eoiNumber ? ` · ${eoiNumber}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[min(60vh,420px)] overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading plants...
            </div>
          ) : loadError ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {loadError}
            </p>
          ) : plants.length === 0 ? (
            <p className="text-sm text-gray-600">No manufacturing plants found for this product.</p>
          ) : (
            <ul className="space-y-2">
              {plants.map((plant) => {
                const rowKey = plant.plantId;
                const isRowDownloading = downloadingPlantKey === rowKey;
                return (
                  <li
                    key={rowKey}
                    className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-gray-900">{plant.plantName}</div>
                      {plant.location ? (
                        <div className="mt-0.5 text-xs leading-relaxed text-gray-600">
                          {plant.location}
                        </div>
                      ) : 
                      null}
                    </div>
                    <button
                      type="button"
                      className={cn(
                        adminSecondaryButtonClassName,
                        'inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs',
                      )}
                      disabled={busy}
                      onClick={() => onDownloadPlant(plant)}
                    >
                      {isRowDownloading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      Download
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 px-5 py-4">
          <button
            type="button"
            className={cn(adminPrimaryButtonClassName, 'inline-flex items-center gap-1.5')}
            disabled={busy || loading || plants.length === 0}

            onClick={onDownloadAll}
          >
            {downloadingAll ? 
            <Loader2 className="h-4 w-4 animate-spin" /> : 
            <Download className="h-4 w-4" />}
            {plants.length > 1 ? 'Download all plants' : 'Download certificate'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
