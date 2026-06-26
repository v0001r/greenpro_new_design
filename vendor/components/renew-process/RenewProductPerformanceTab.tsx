'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import VendorSectionHeader from '@/components/urn-details/VendorSectionHeader';
import toast from 'react-hot-toast';
import Dropzone from '@/components/ui/Dropzone';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { VendorDocumentPreviewModal } from '@/components/urn/VendorDocumentPreviewModal';
import { VendorDocumentVersionCell } from '@/components/urn/VendorDocumentVersionCell';
import { ProductPerformanceIntroBody } from '@/components/renew-process/ProductPerformanceIntroBody';
import { useRenewalContext } from '@/context/RenewalContext';
import { useRenewDocumentSoftDelete } from '@/hooks/useRenewDocumentSoftDelete';
import { useVendorDocumentPreview } from '@/hooks/useVendorDocumentPreview';
import { buildProductPerformanceSubmitPayload } from '@/lib/productPerformanceSubmit';
import {
  hasAnyProductPerformanceFormFieldFilled,
  hasPersistedProductPerformanceData,
  PRODUCT_PERFORMANCE_AT_LEAST_ONE_FIELD_MESSAGE,
} from '@/lib/productPerformanceFormFilled';
import {
  PRODUCT_PERFORMANCE_FIELD_MAX,
  normalizeProductPerformanceTestReportsForSubmit,
} from '@/lib/productPerformanceValidation';
import {
  PRODUCT_PERFORMANCE_TEST_REPORT_ACCEPT,
  PRODUCT_PERFORMANCE_TEST_REPORT_USER_MESSAGE,
  filterProductPerformanceTestReportFiles,
  isProductPerformanceTestReportAllowed,
} from '@/lib/productPerformanceTestReportUpload';
import { STANDARD_DOCUMENT_UPLOAD_HINT } from '@/lib/standardDocumentUpload';
import { resolveUrnDocumentUrl } from '@/lib/urnDocumentUrl';
import {
  renewTabShowsResubmitNextOnly,
  resolveRenewProcessTabReadOnly,
} from '@/lib/renew/renewTabResubmit';
import { filterRenewVisibleDocuments } from '@/lib/renew/renewDocumentKeepList';
import { verifyRenewProductPerformanceDocumentStillPresent } from '@/lib/renew/renewDocumentVerify';
import { getRenewProductPerformanceDocumentsFromQuickView } from '@/lib/renew/productPerformanceDocuments';
import {
  getRenewProductPerformance,
  submitRenewProductPerformance,
} from '@/services/renew/renewProductPerformance.service';
import {
  parseProductPerformanceSubmitResult,
  PRODUCT_PERFORMANCE_MAX_FILES,
} from '@/services/productPerformance.service';
import { resolvePrimaryRenewEoiNoFromRenewSource } from '@/lib/renew/renewQuickViewProducts';
import {
  buildProductPerformanceHydrationPayload,
  readRenewSectionDocuments,
} from '@/lib/renew/renewDetailsExtract';
import {
  collectRenewProductPerformanceDocumentIds,
  extractRenewProductPerformanceDocumentIds,
  extractRenewProductPerformanceTestReportsFromPost,
  hydrateRenewProductPerformanceTableRows,
} from '@/lib/renew/renewProductPerformancePayload';
import { toRenewDetailsShape } from '@/services/renew/renewUrnDetails.service';
import {
  formatVendorProcessTabAlreadyUpToDateMessage,
  formatVendorProcessTabSavedMessage,
} from '@/lib/vendorUrnTabSaveMessages';
import { useRenewIntroAccordion } from '@/lib/renew/useRenewAccordionState';

const RENEW_PP_SECTION_KEY = 'pp';

type TestReportRow = { productName: string; testReportFileName: string };

function defaultRow(): TestReportRow {
  return { productName: '', testReportFileName: '' };
}

function applyTestReportRows(
  reports: Array<{ productName: string; testReportFileName: string }>
): TestReportRow[] {
  return reports.length > 0
    ? reports.map((r) => ({
        productName: r.productName,
        testReportFileName: r.testReportFileName,
      }))
    : [defaultRow()];
}

type PerfDocRow = {
  id: string;
  preview: ReactNode;
  versionHistory?: ReactNode;
  deleting: boolean;
  onDelete: () => void;
};

const footerButtonClass =
  'h-10 inline-flex items-center gap-2 px-4 bg-[#15803D] text-white rounded-lg hover:bg-[#166534] transition-colors text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60';

export default function RenewProductPerformanceTab() {
  const router = useRouter();
  const {
    urnNo,
    urnStatus,
    vendorTabReviewGuidance,
    productRenewStatus,
    renewalCycleId,
    urnDetails,
    quickView,
    refetchAll,
  } = useRenewalContext();
  const readOnly = resolveRenewProcessTabReadOnly(urnStatus, vendorTabReviewGuidance, 'product-performance');
  const showResubmitNextOnly = renewTabShowsResubmitNextOnly(
    urnStatus,
    vendorTabReviewGuidance,
    'product-performance'
  );
  const paymentTabHref = `/renew-process/${encodeURIComponent(urnNo)}/payment`;
  const manufacturingTabHref = `/renew-process/${encodeURIComponent(urnNo)}/manufacturing`;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [testReportRows, setTestReportRows] = useState<TestReportRow[]>([defaultRow()]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [existingDocumentIds, setExistingDocumentIds] = useState<number[] | null>(null);
  const [filesError, setFilesError] = useState<string | null>(null);
  const skipHydrateOnceRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const { isOpen: isIntroOpen, toggleIntro: toggleIntroOpen, restoreIntro } = useRenewIntroAccordion({
    sectionKey: RENEW_PP_SECTION_KEY,
    urnNo,
    renewalCycleId,
  });
  const { documentPreview, closeDocumentPreview, renderDocumentTypeBadge } = useVendorDocumentPreview();

  const detailsShape = useMemo(() => toRenewDetailsShape(urnDetails), [urnDetails]);

  const defaultProductName = useMemo(() => {
    const qv = (quickView?.product_details ?? quickView?.productDetails) as
      | Record<string, unknown>
      | undefined;
    const fromQv = String(qv?.productName ?? qv?.product_name ?? '').trim();
    if (fromQv) return fromQv;
    const row = detailsShape?.items?.[0] as Record<string, unknown> | undefined;
    return String(row?.productName ?? row?.product_name ?? '').trim();
  }, [quickView, detailsShape]);

  const hydrateFromApi = useCallback(async () => {
    if (skipHydrateOnceRef.current) {
      skipHydrateOnceRef.current = false;
      restoreIntro();
      return;
    }

    const showPageLoader = !hasLoadedOnceRef.current;
    if (showPageLoader) setLoading(true);
    try {
      const detailsPayload = buildProductPerformanceHydrationPayload(detailsShape);
      if (detailsPayload) {
        const fromDetails = hydrateRenewProductPerformanceTableRows(detailsPayload);
        setTestReportRows(
          applyTestReportRows(fromDetails.length > 0 ? fromDetails : [defaultRow()])
        );
        setExistingDocumentIds(extractRenewProductPerformanceDocumentIds(detailsPayload));
        return;
      }

      const data = await getRenewProductPerformance(urnNo, renewalCycleId);
      const fromSection = hydrateRenewProductPerformanceTableRows(data);
      if (fromSection.length > 0) {
        setTestReportRows(applyTestReportRows(fromSection));
        setExistingDocumentIds(extractRenewProductPerformanceDocumentIds(data));
        return;
      }

      setTestReportRows([defaultRow()]);
    } catch {
      const fallbackDocs = getRenewProductPerformanceDocumentsFromQuickView(quickView);
      const ids = fallbackDocs
        .map((d) => Number(d.productDocumentId))
        .filter((id) => Number.isFinite(id) && id > 0);
      setExistingDocumentIds(ids);
      setTestReportRows([defaultRow()]);
    } finally {
      restoreIntro();
      setLoading(false);
      hasLoadedOnceRef.current = true;
    }
  }, [urnNo, renewalCycleId, detailsShape, quickView, restoreIntro]);

  useEffect(() => {
    void hydrateFromApi();
  }, [hydrateFromApi]);

  const persistedTestReports = useMemo(() => {
    const detailsPayload = buildProductPerformanceHydrationPayload(detailsShape);
    if (detailsPayload) {
      return hydrateRenewProductPerformanceTableRows(detailsPayload);
    }
    return [] as TestReportRow[];
  }, [detailsShape]);

  const refetchAfterDocumentDelete = useCallback(async () => {
    await refetchAll();
    await hydrateFromApi();
  }, [refetchAll, hydrateFromApi]);

  const rawExistingDocs = useMemo(() => {
    const fromDetails = readRenewSectionDocuments(detailsShape, quickView as Record<string, unknown>, {
      documentFormIncludes: 'product_performance',
      rowDocKeys: ['product_performance_documents'],
      rootDocKeys: ['product_performance_documents'],
    });
    if (fromDetails.length > 0) return fromDetails;
    return getRenewProductPerformanceDocumentsFromQuickView(quickView);
  }, [detailsShape, quickView]);

  const existingDocs = useMemo(
    () => filterRenewVisibleDocuments(rawExistingDocs, existingDocumentIds),
    [rawExistingDocs, existingDocumentIds]
  );

  const instantDeleteProductPerformanceDocument = useCallback(
    async (documentId: number) => {
      if (!renewalCycleId?.trim()) {
        throw new Error('Renewal cycle is not loaded. Refresh the page and try again.');
      }

      const baseKeepIds =
        existingDocumentIds ?? extractRenewProductPerformanceDocumentIds(rawExistingDocs);
      const nextKeepIds = baseKeepIds.filter((id) => id !== documentId);
      const remainingDocs = rawExistingDocs.filter(
        (doc) => Number(doc.productDocumentId) !== documentId
      );
      const submitPayload = buildProductPerformanceSubmitPayload(testReportRows, []);
      const eoiNo = resolvePrimaryRenewEoiNoFromRenewSource(urnDetails, quickView);

      await submitRenewProductPerformance({
        urnNo,
        eoiNo: eoiNo || undefined,
        renewalCycleId,
        productPerformanceStatus: 1,
        renewalType: productRenewStatus,
        testReports: submitPayload.testReports,
        files: [],
        existingDocumentIds: collectRenewProductPerformanceDocumentIds(nextKeepIds, remainingDocs),
      });
    },
    [
      urnNo,
      renewalCycleId,
      productRenewStatus,
      existingDocumentIds,
      rawExistingDocs,
      testReportRows,
      urnDetails,
      quickView,
    ]
  );

  const handleDocumentRemoved = useCallback(
    (documentId: number) => {
      setExistingDocumentIds((prev) => {
        const base = prev ?? extractRenewProductPerformanceDocumentIds(rawExistingDocs);
        return base.filter((id) => id !== documentId);
      });
    },
    [rawExistingDocs]
  );

  const verifyProductPerformanceDocumentDeleted = useCallback(
    async (documentId: number): Promise<boolean> =>
      verifyRenewProductPerformanceDocumentStillPresent(
        () => getRenewProductPerformance(urnNo, renewalCycleId),
        extractRenewProductPerformanceDocumentIds,
        documentId
      ),
    [urnNo, renewalCycleId]
  );

  const { deleteExistingDocument, isDeleting, deleteConfirmModal } = useRenewDocumentSoftDelete({
    urnNo,
    renewalCycleId,
    sectionKey: 'product_performance',
    preferSectionPostDelete: true,
    instantDeleteDocument: instantDeleteProductPerformanceDocument,
    verifyDocumentDeleted: verifyProductPerformanceDocumentDeleted,
    onDocumentRemoved: handleDocumentRemoved,
    onDeleted: refetchAfterDocumentDelete,
  });

  const performanceDocumentRows = useMemo((): PerfDocRow[] => {
    const existingRows: PerfDocRow[] = existingDocs.map((doc, i) => {
      const link = String(doc.documentLink ?? doc.document_url ?? doc.link ?? '');
      const docUrl = resolveUrnDocumentUrl(link);
      const originalName = String(
        doc.documentOriginalName ?? doc.originalName ?? doc.name ?? doc.documentName ?? 'Document'
      );
      const deleting = isDeleting(doc);

      return {
        id: String(doc.productDocumentId ?? doc._id ?? `existing-${i}`),
        preview: renderDocumentTypeBadge(originalName, docUrl, !readOnly),
        versionHistory: <VendorDocumentVersionCell doc={doc} sectionKey="product_performance" />,
        deleting,
        onDelete: () => {
          void deleteExistingDocument(doc);
        },
      };
    });

    const newRows: PerfDocRow[] = newFiles.map((file, idx) => ({
      id: `new-${file.name}-${idx}`,
      preview: renderDocumentTypeBadge(file.name, file),
      deleting: false,
      onDelete: () => setNewFiles((prev) => prev.filter((f) => f !== file)),
    }));

    return [...existingRows, ...newRows];
  }, [
    existingDocs,
    newFiles,
    renderDocumentTypeBadge,
    readOnly,
    deleteExistingDocument,
    isDeleting,
  ]);

  const performanceDocumentColumns = useMemo((): DataTableColumn<PerfDocRow>[] => {
    return [
      { header: 'Document', accessor: 'preview', widthClassName: 'w-28', render: (v) => v as ReactNode },
      {
        header: 'History',
        accessor: 'versionHistory',
        widthClassName: 'w-28',
        render: (v) => (v as ReactNode) ?? <span className="text-gray-400">—</span>,
      },
    ];
  }, []);

  const handleSave = async (): Promise<boolean> => {
    if (readOnly) {
      toast.error('Renewal process forms are read-only at the current URN status.');
      return false;
    }

    if (!renewalCycleId?.trim()) {
      toast.error('Renewal cycle is not loaded. Refresh the page or complete renewal payment setup.');
      return false;
    }

    const validFiles = newFiles.filter(
      (f) => filterProductPerformanceTestReportFiles([f]).allowed.length > 0
    );
    if (validFiles.length !== newFiles.length) {
      setFilesError(PRODUCT_PERFORMANCE_TEST_REPORT_USER_MESSAGE);
      toast.error(PRODUCT_PERFORMANCE_TEST_REPORT_USER_MESSAGE);
      return false;
    }

    const normalizedFromForm = normalizeProductPerformanceTestReportsForSubmit(testReportRows);
    const normalizedExisting = normalizeProductPerformanceTestReportsForSubmit(persistedTestReports);
    const hasExistingPerformanceDocs = existingDocs.length > 0;
    const hasPersisted = hasPersistedProductPerformanceData({
      hasExistingPerformanceDocs,
      existingTestReports: normalizedExisting,
    });
    const hasSameTestReports =
      JSON.stringify(normalizedFromForm) === JSON.stringify(normalizedExisting);

    if (hasPersisted && hasSameTestReports && validFiles.length === 0) {
      toast.success(formatVendorProcessTabAlreadyUpToDateMessage('product-performance'));
      return true;
    }

    if (
      !hasAnyProductPerformanceFormFieldFilled({
        testReportRows,
        performanceTestReportFiles: validFiles,
        defaultProductName,
        hasExistingPerformanceDocs,
      })
    ) {
      toast.error(PRODUCT_PERFORMANCE_AT_LEAST_ONE_FIELD_MESSAGE);
      return false;
    }

    const submitPayload = buildProductPerformanceSubmitPayload(testReportRows, validFiles);
    const normalizedTestReports = submitPayload.testReports;

    if (submitPayload.files.length > PRODUCT_PERFORMANCE_MAX_FILES) {
      toast.error(
        `Too many test report files (max ${PRODUCT_PERFORMANCE_MAX_FILES}). Remove some files or rows before saving.`
      );
      return false;
    }

    const eoiNo = resolvePrimaryRenewEoiNoFromRenewSource(urnDetails, quickView);
    const keepDocumentIds = collectRenewProductPerformanceDocumentIds(
      existingDocumentIds ?? extractRenewProductPerformanceDocumentIds(rawExistingDocs),
      existingDocs
    );

    try {
      setSubmitting(true);
      const response = await submitRenewProductPerformance({
        urnNo,
        eoiNo: eoiNo || undefined,
        renewalCycleId,
        productPerformanceStatus: 1,
        renewalType: productRenewStatus,
        testReports: normalizedTestReports,
        files: submitPayload.files,
        existingDocumentIds: keepDocumentIds,
      });
      const parsed = parseProductPerformanceSubmitResult(response);
      const detail =
        parsed.filesUploaded && parsed.filesUploaded > 0
          ? `(${parsed.filesUploaded} file${parsed.filesUploaded === 1 ? '' : 's'} uploaded)`
          : undefined;
      toast.success(
        parsed.message || formatVendorProcessTabSavedMessage('product-performance', { detail })
      );

      const fromPost = extractRenewProductPerformanceTestReportsFromPost(response);
      const rowsAfterSave =
        fromPost.length > 0
          ? fromPost.map((row) => ({
              productName: row.productName,
              testReportFileName: row.testReportFileName,
            }))
          : normalizedTestReports.length > 0
            ? normalizedTestReports.map((row) => ({
                productName: row.productName,
                testReportFileName: row.testReportFileName,
              }))
            : [defaultRow()];
      setTestReportRows(rowsAfterSave);
      setNewFiles([]);
      setFilesError(null);
      skipHydrateOnceRef.current = true;
      await refetchAll({ silent: true });
      restoreIntro();
      return true;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || 'Failed to save Product Performance');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="card-modern py-10 text-center text-sm text-gray-500">
        Loading product performance...
      </div>
    );
  }

  return (
    <div className="card-modern">
      <div className="mb-6 overflow-hidden rounded-xl border border-[#15803d]/25 bg-[#f0f7f2]">
        <VendorSectionHeader
          title="Product Performance - Introduction"
          expanded={isIntroOpen}
          onToggle={toggleIntroOpen}
        />
        {isIntroOpen ? (
          <div className="space-y-6 border-t border-[#15803d]/20 bg-white p-6 text-gray-700">
            <ProductPerformanceIntroBody />
          </div>
        ) : null}
      </div>

      <div className="space-y-6 border-t border-gray-200 bg-white p-6">
        <div>
          <div className="text-base font-semibold text-gray-800">Test Reports</div>
          <div className="mt-1 text-sm text-gray-600">
            Use one row per test report metadata entry. On save, only the rows you enter here are sent as
            testReports. Uploaded files below are stored separately and do not add rows to this table
            automatically.
          </div>

          <div className="mt-4 space-y-3">
            {testReportRows.map((row, idx) => (
              <div key={`pp-row-${idx}`} className="grid grid-cols-1 items-start gap-3 md:grid-cols-5">
                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={row.productName}
                    disabled={readOnly}
                    onChange={(e) => {
                      const value = e.target.value;
                      setTestReportRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, productName: value } : r))
                      );
                    }}
                    placeholder="Enter product name"
                    maxLength={PRODUCT_PERFORMANCE_FIELD_MAX}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:bg-gray-50"
                  />
                </div>
                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={row.testReportFileName}
                    disabled={readOnly}
                    onChange={(e) => {
                      const value = e.target.value;
                      setTestReportRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, testReportFileName: value } : r))
                      );
                    }}
                    placeholder="Enter test report file name"
                    maxLength={PRODUCT_PERFORMANCE_FIELD_MAX}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:bg-gray-50"
                  />
                </div>
                {!readOnly ? (
                  <div className="flex md:col-span-1 md:justify-end md:pt-2">
                    {idx === 0 ? (
                      <button
                        type="button"
                        onClick={() => setTestReportRows((prev) => [...prev, defaultRow()])}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#15803D] px-4 text-sm font-medium text-white transition-colors hover:bg-[#166534]"
                      >
                        <Plus size={18} />
                        Add Row
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setTestReportRows((prev) =>
                            prev.length <= 1 ? [defaultRow()] : prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="inline-flex h-10 w-10 items-center justify-center rounded-md text-gray-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Delete row"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Optional. Fill product name and/or file name per row, or upload test report files below.
          </p>
        </div>

        <div className="space-y-6">
          <div className="text-base font-semibold text-gray-800">
            Upload: Product Performance Test Reports
          </div>

          {!readOnly ? (
            <>
              <Dropzone
                accept={PRODUCT_PERFORMANCE_TEST_REPORT_ACCEPT}
                maxFiles={PRODUCT_PERFORMANCE_MAX_FILES}
                enforceMaxFiles
                validateFile={isProductPerformanceTestReportAllowed}
                value={newFiles}
                onChange={setNewFiles}
                onAddFilesResult={({ rejected, accepted }) => {
                  if (rejected.length > 0) {
                    setFilesError(PRODUCT_PERFORMANCE_TEST_REPORT_USER_MESSAGE);
                  } else if (accepted.length > 0 && rejected.length === 0) {
                    setFilesError(null);
                  }
                }}
              />
              {filesError ? (
                <p className="text-sm text-red-600" role="alert">
                  {filesError}
                </p>
              ) : null}
              <p className="text-xs text-gray-500">
                Allowed: PDF (.pdf) and Excel (.xls, .xlsx) only. Up to {PRODUCT_PERFORMANCE_MAX_FILES}{' '}
                new files per save.
              </p>
            </>
          ) : null}

          <DataTable
            columns={performanceDocumentColumns}
            data={performanceDocumentRows}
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
        </div>
      </div>

      {!readOnly || showResubmitNextOnly ? (
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            disabled={submitting}
            className={footerButtonClass}
            onClick={() => {
              router.prefetch(paymentTabHref);
              router.push(paymentTabHref);
            }}
          >
            Previous Section
          </button>
          {showResubmitNextOnly ? (
            <button
              type="button"
              disabled={submitting}
              className={footerButtonClass}
              onClick={() => {
                router.prefetch(manufacturingTabHref);
                router.push(manufacturingTabHref);
              }}
            >
              Next Section
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              className={footerButtonClass}
              onClick={async () => {
                router.prefetch(manufacturingTabHref);
                const saved = await handleSave();
                if (saved) {
                  router.push(manufacturingTabHref);
                }
              }}
            >
              {submitting ? 'Saving...' : 'Save & Next Section'}
            </button>
          )}
        </div>
      ) : null}

      {deleteConfirmModal}
      <VendorDocumentPreviewModal preview={documentPreview} onClose={closeDocumentPreview} />
    </div>
  );
}
