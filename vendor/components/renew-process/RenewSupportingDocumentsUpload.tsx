'use client';

import { useMemo, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import Dropzone from '@/components/ui/Dropzone';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { VendorDocumentPreviewModal } from '@/components/urn/VendorDocumentPreviewModal';
import { VendorDocumentVersionCell } from '@/components/urn/VendorDocumentVersionCell';
import { useVendorDocumentPreview } from '@/hooks/useVendorDocumentPreview';
import {
  MP_WM_SUPPORTING_DOC_ACCEPT,
  MP_WM_SUPPORTING_DOC_USER_MESSAGE,
  filterMpWmSupportingDocFiles,
  isMpWmSupportingDocAllowed,
} from '@/lib/mpWmSupportingDocumentUpload';
import { STANDARD_DOCUMENT_UPLOAD_HINT } from '@/lib/standardDocumentUpload';
import { resolveUrnDocumentUrl } from '@/lib/urnDocumentUrl';

type SupportingDocRow = {
  id: string;
  preview: ReactNode;
  versionHistory?: ReactNode;
  deleting: boolean;
  onDelete: () => void;
};

export type RenewSupportingDocumentsUploadProps = {
  urnNo: string;
  sectionKey: string;
  existingDocs: Array<Record<string, unknown>>;
  newFiles: File[];
  onNewFilesChange: (files: File[]) => void;
  readOnly: boolean;
  filesError: string | null;
  onFilesErrorChange: (message: string | null) => void;
  /** When set, existing docs not in this list are hidden and removable. */
  keepDocumentIds?: number[];
  onKeepDocumentIdsChange?: (ids: number[]) => void;
  /** Immediate soft delete via API (uncertified flow). Takes precedence over keep-list removal. */
  onDeleteExistingDocument?: (doc: Record<string, unknown>) => void | Promise<void>;
  isExistingDocumentDeleting?: (doc: Record<string, unknown>) => boolean;
  maxFiles?: number;
};

function filterVisibleExistingDocs(
  docs: Array<Record<string, unknown>>,
  keepDocumentIds: number[] | undefined
): Array<Record<string, unknown>> {
  if (!keepDocumentIds || keepDocumentIds.length === 0) return docs;
  const keep = new Set(keepDocumentIds);
  return docs.filter((doc) => {
    const id = Number(doc.productDocumentId);
    return !Number.isFinite(id) || id <= 0 || keep.has(id);
  });
}

export function RenewSupportingDocumentsUpload({
  sectionKey,
  existingDocs,
  newFiles,
  onNewFilesChange,
  readOnly,
  filesError,
  onFilesErrorChange,
  keepDocumentIds,
  onKeepDocumentIdsChange,
  onDeleteExistingDocument,
  isExistingDocumentDeleting,
  maxFiles = 10,
}: RenewSupportingDocumentsUploadProps) {
  const { documentPreview, closeDocumentPreview, renderDocumentTypeBadge } = useVendorDocumentPreview();

  const visibleExistingDocs = useMemo(
    () => filterVisibleExistingDocs(existingDocs, keepDocumentIds),
    [existingDocs, keepDocumentIds]
  );

  const rows = useMemo((): SupportingDocRow[] => {
    const existingRows: SupportingDocRow[] = visibleExistingDocs.map((doc, i) => {
      const link = String(doc.documentLink ?? doc.document_url ?? doc.link ?? '');
      const docUrl = resolveUrnDocumentUrl(link);
      const originalName = String(
        doc.documentOriginalName ?? doc.originalName ?? doc.name ?? doc.documentName ?? 'Document'
      );
      const docId = Number(doc.productDocumentId);
      return {
        id: String(doc.productDocumentId ?? doc._id ?? `existing-${i}`),
        preview: renderDocumentTypeBadge(originalName, docUrl, !readOnly),
        versionHistory: <VendorDocumentVersionCell doc={doc} sectionKey={sectionKey} />,
        deleting: isExistingDocumentDeleting?.(doc) ?? false,
        onDelete: () => {
          if (onDeleteExistingDocument) {
            void onDeleteExistingDocument(doc);
            return;
          }
          if (!Number.isFinite(docId) || docId <= 0 || !onKeepDocumentIdsChange || !keepDocumentIds) return;
          onKeepDocumentIdsChange(keepDocumentIds.filter((id) => id !== docId));
        },
      };
    });

    const newRows: SupportingDocRow[] = newFiles.map((file, idx) => ({
      id: `new-${file.name}-${idx}`,
      preview: renderDocumentTypeBadge(file.name, file),
      deleting: false,
      onDelete: () => onNewFilesChange(newFiles.filter((f) => f !== file)),
    }));

    return [...existingRows, ...newRows];
  }, [
    visibleExistingDocs,
    newFiles,
    renderDocumentTypeBadge,
    readOnly,
    sectionKey,
    keepDocumentIds,
    onKeepDocumentIdsChange,
    onDeleteExistingDocument,
    isExistingDocumentDeleting,
    onNewFilesChange,
  ]);

  const columns = useMemo((): DataTableColumn<SupportingDocRow>[] => {
    return [
      { header: 'Document', accessor: 'preview', widthClassName: 'w-48', render: (v) => v as ReactNode },
      {
        header: 'History',
        accessor: 'versionHistory',
        widthClassName: 'w-28',
        render: (v) => (v as ReactNode) ?? <span className="text-gray-400">—</span>,
      },
    ];
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-bold text-gray-900">Upload: Supporting Documents</h4>
        <p className="mt-1 text-sm text-gray-600">{MP_WM_SUPPORTING_DOC_USER_MESSAGE}</p>
      </div>

      {!readOnly ? (
        <>
          <Dropzone
            accept={MP_WM_SUPPORTING_DOC_ACCEPT}
            maxFiles={maxFiles}
            enforceMaxFiles
            validateFile={isMpWmSupportingDocAllowed}
            value={newFiles}
            onChange={(files) => {
              const { allowed, rejected } = filterMpWmSupportingDocFiles(files);
              if (rejected.length > 0) {
                onFilesErrorChange(MP_WM_SUPPORTING_DOC_USER_MESSAGE);
              } else if (allowed.length > 0) {
                onFilesErrorChange(null);
              }
              onNewFilesChange(allowed);
            }}
          />
          {filesError ? (
            <p className="text-sm font-medium text-red-500" role="alert">
              {filesError}
            </p>
          ) : null}
          <p className="text-xs text-gray-500">
            {STANDARD_DOCUMENT_UPLOAD_HINT} Up to {maxFiles} new files per save.
          </p>
        </>
      ) : null}

      <DataTable
        columns={columns}
        data={rows}
        getRowKey={(r) => r.id}
        loading={false}
        skeletonRowCount={4}
        tableClassName="min-w-[420px]"
        headerRowClassName="border-b border-black bg-gray-50"
        emptyLabel="No file uploaded"
        actions={
          readOnly
            ? undefined
            : [
                {
                  label: 'Delete',
                  onClick: (row) => {
                    if (row.deleting) return;
                    row.onDelete();
                  },
                  icon: <Trash2 className="h-5 w-5 text-gray-400 group-hover:text-red-600" />,
                },
              ]
        }
        actionsColumnClassName="w-24"
        containerClassName="shadow-none border-gray-200"
      />

      <VendorDocumentPreviewModal preview={documentPreview} onClose={closeDocumentPreview} />
    </div>
  );
}
