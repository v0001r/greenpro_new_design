'use client';

import { Trash2 } from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';

/** Vendor document delete — red trash icon (URN tabs, document tables). */
export const vendorDocumentDeleteButtonClass =
  'inline-flex h-10 w-10 items-center justify-center rounded-md text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50';

/** DataTable action column delete button (matches document upload tables). */
export const vendorDocumentDeleteTableActionButtonClass =
  'h-10 w-10 text-red-600 hover:bg-red-50 hover:text-red-700';

export const vendorDocumentDeleteTrashIconClass = 'h-5 w-5 text-red-600';

type DocumentDeleteIconButtonProps = {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
};

export function DocumentDeleteIconButton({
  onClick,
  disabled = false,
  loading = false,
  className = '',
}: DocumentDeleteIconButtonProps) {
  const label = loading ? 'Deleting document' : 'Delete document';
  const button = (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={label}
      className={`${vendorDocumentDeleteButtonClass} ${className}`.trim()}
    >
      <Trash2 className="h-5 w-5" />
    </button>
  );

  return (
    <Tooltip content={loading ? 'Deleting...' : 'Delete'} side="bottom">
      {disabled || loading ? <span className="inline-flex">{button}</span> : button}
    </Tooltip>
  );
}
