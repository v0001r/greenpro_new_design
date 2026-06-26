'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle, FileText, Loader2 } from 'lucide-react';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useRenewalContext } from '@/context/RenewalContext';
import VendorActivityTimeline from '@/components/urn-details/VendorActivityTimeline';
import {
  VendorUrnContentCard,
  VendorUrnSummaryMetric,
  VendorUrnSummaryMetricGrid,
} from '@/components/urn-details/VendorUrnContentCard';
import { urnDetailsTheme } from '@/components/urn-details/urnDetailsTheme';
import RenewVendorQuickViewActionPanel from '@/components/renew-process/RenewVendorQuickViewActionPanel';
import {
  buildManufacturingUnitGroups,
  formatQuickViewAmount,
} from '@/lib/quickViewHelpers';
import { buildRenewVendorQuickViewDocumentRows } from '@/lib/renew/renewQuickViewDocuments';
import {
  getRenewWorkflowProgressWidth,
  getRenewWorkflowStepsByUrnStatus,
} from '@/lib/renew/renewWorkflowSteps';
import { getRenewFlowStatusLabel, shouldShowRenewSubmitForReview } from '@/lib/renew/renewFlowStatus';
import { RENEW_URN_STATUS } from '@/lib/renew/urnStatus';
import { areAllRenewProcessTabsSavedForReview } from '@/lib/renew/renewProcessTabsReviewReady';
import { readRenewQuickViewFeeAmount, resolveRenewPayment } from '@/lib/renew/payments';
import { buildRenewUrnDetailsView } from '@/lib/renew/renewUrnDetailsView';
import {
  buildCertifiedEoiSet,
  filterPlantsToCertifiedEois,
  filterRenewEligibleProducts,
} from '@/lib/renew/renewEligibleProducts';
import { renewTabHref, RENEW_PROCESS_TABS } from '@/lib/renew/constants';
import {
  activityLogGetByUrnPath,
  extractActivityLogsPayload,
  type UrnActivityLogItem,
} from '@/lib/urnActivityLog';
import api from '@/utils/api';
import toast from 'react-hot-toast';
import { submitRenewProcessForReview } from '@/services/renew/renewUrnStatus.service';
import { vendorRoute } from '@/lib/publicPath';

function countUnitsForEoi(eoi: string, plants: Array<Record<string, unknown>>): number {
  const key = eoi.trim();
  if (!key || key === '—') return 0;
  return plants.filter((p) => String(p.eoiNo ?? p.eoi_no ?? '').trim() === key).length;
}

function renewStatusBadgeVariant(urnStatus: number): 'success' | 'warning' | 'default' | 'info' {
  const status = Number(urnStatus);
  if (status === RENEW_URN_STATUS.VERIFICATION_COMPLETED) return 'success';
  if (
    status === RENEW_URN_STATUS.PAYMENT_SUBMITTED ||
    status === RENEW_URN_STATUS.CHECK_PROCESS_FORMS ||
    status === RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING
  ) {
    return 'warning';
  }
  if (status === RENEW_URN_STATUS.PAYMENT_APPROVED || status === RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING) {
    return 'info';
  }
  return 'default';
}

export default function RenewQuickViewTab() {
  const { urnNo, urnStatus, renewalCycleId, quickView, urnDetails, refetchAll } = useRenewalContext();
  const [activityLogs, setActivityLogs] = useState<UrnActivityLogItem[]>([]);
  const [activityLogsLoading, setActivityLogsLoading] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);

  const detailsView = useMemo(
    () => buildRenewUrnDetailsView(urnDetails, renewalCycleId),
    [urnDetails, renewalCycleId]
  );

  useEffect(() => {
    let cancelled = false;
    const path = activityLogGetByUrnPath(urnNo);
    setActivityLogsLoading(true);
    void (async () => {
      try {
        const data = await api.get(path, { params: { page: 1, limit: 30 } });
        if (!cancelled) {
          setActivityLogs(extractActivityLogsPayload(data));
        }
      } catch {
        if (!cancelled) setActivityLogs([]);
      } finally {
        if (!cancelled) setActivityLogsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [urnNo]);

  const products = useMemo(() => {
    if (detailsView?.products.length) return detailsView.products;
    const raw = quickView?.products ?? quickView?.productList ?? quickView?.eois ?? [];
    const rows = (Array.isArray(raw) ? raw : []).map((item) => item as Record<string, unknown>);
    return filterRenewEligibleProducts(rows);
  }, [detailsView, quickView]);

  const certifiedEoiKeys = useMemo(
    () => buildCertifiedEoiSet(products, urnDetails?.items),
    [products, urnDetails?.items]
  );

  const plants = useMemo(() => {
    const rawRows = detailsView?.plants.length
      ? detailsView.plants
      : (() => {
          const raw =
            quickView?.plants ??
            quickView?.manufacturingUnitsSummary ??
            quickView?.manufacturingUnits ??
            [];
          return (Array.isArray(raw) ? raw : []).map((item) => item as Record<string, unknown>);
        })();
    return filterPlantsToCertifiedEois(rawRows, certifiedEoiKeys);
  }, [detailsView, quickView, certifiedEoiKeys]);

  const documents = useMemo(() => {
    if (detailsView?.documents.length) return detailsView.documents;
    const raw = quickView?.all_renew_product_documents ?? quickView?.documents ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [detailsView, quickView]);

  const documentRows = useMemo(() => {
    const payments: unknown[] = [];
    const renewPaymentRow = resolveRenewPayment(urnDetails, quickView, renewalCycleId);
    if (renewPaymentRow) payments.push(renewPaymentRow);
    if (Array.isArray(detailsView?.payments)) payments.push(...detailsView.payments);
    if (Array.isArray(quickView?.payments)) payments.push(...quickView.payments);
    if (quickView?.payment && typeof quickView.payment === 'object') payments.push(quickView.payment);
    return buildRenewVendorQuickViewDocumentRows(documents, payments, renewalCycleId);
  }, [documents, detailsView, quickView, urnDetails, renewalCycleId]);

  const productDetails = useMemo(() => {
    if (detailsView?.productDetails && Object.keys(detailsView.productDetails).length > 0) {
      return detailsView.productDetails;
    }
    const qv = (quickView ?? {}) as Record<string, unknown>;
    return (qv.product_details ?? qv.productDetails ?? products[0] ?? {}) as Record<string, unknown>;
  }, [detailsView, quickView, products]);

  const manufacturingUnitGroups = useMemo(
    () =>
      buildManufacturingUnitGroups({
        plants,
        products,
        defaultEoi: String(productDetails.eoiNo ?? productDetails.eoi_no ?? '—'),
        defaultProductName: String(productDetails.productName ?? productDetails.product_name ?? '—'),
      }),
    [plants, products, productDetails]
  );

  const categoryName = detailsView?.categoryName ?? '—';
  const manufacturerName = detailsView?.manufacturerName ?? '—';
  const renewalFee = useMemo(
    () => readRenewQuickViewFeeAmount(urnDetails, quickView, renewalCycleId),
    [urnDetails, quickView, renewalCycleId]
  );

  const productsUnderUrnCount =
    products.length > 0
      ? products.length
      : plants.length > 0
        ? new Set(plants.map((p) => String(p.eoiNo ?? p.eoi_no ?? '').trim()).filter(Boolean)).size
        : 1;

  const workflowSteps = useMemo(() => getRenewWorkflowStepsByUrnStatus(urnStatus), [urnStatus]);
  const workflowProgressWidth = useMemo(() => getRenewWorkflowProgressWidth(urnStatus), [urnStatus]);
  const renewalStatusLabel = useMemo(() => getRenewFlowStatusLabel(urnStatus), [urnStatus]);
  const renewalStatusVariant = useMemo(() => renewStatusBadgeVariant(urnStatus), [urnStatus]);

  const showSubmitForReview = shouldShowRenewSubmitForReview(urnStatus);
  const canSubmitForReview = useMemo(
    () => areAllRenewProcessTabsSavedForReview(urnDetails, quickView),
    [urnDetails, quickView]
  );

  const paymentTab = RENEW_PROCESS_TABS.find((t) => t.id === 'payment');
  const paymentTabHref = paymentTab ? vendorRoute(renewTabHref(urnNo, paymentTab)) : '#';

  const runSubmitForReview = useCallback(async () => {
    try {
      setSubmittingReview(true);
      await submitRenewProcessForReview({ urnNo, renewalCycleId });
      toast.success('Submitted for review successfully');
      await refetchAll();
      setSubmitConfirmOpen(false);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || 'Failed to submit for review');
    } finally {
      setSubmittingReview(false);
    }
  }, [urnNo, renewalCycleId, refetchAll]);

  const handleSubmitForReviewClick = () => {
    if (!canSubmitForReview) {
      toast.error('Save every renewal process tab through Innovation before submitting for review.');
      return;
    }
    setSubmitConfirmOpen(true);
  };

  return (
    <div className="min-w-0 max-w-full space-y-4 sm:space-y-6">
      <div className={urnDetailsTheme.contentCard}>
        <h3 className={`mb-4 ${urnDetailsTheme.cardTitle}`}>Renewal Workflow Progress</h3>
        <div className="-mx-1 overflow-x-auto pb-2">
          <div className="relative flex min-w-[640px] items-center justify-between px-1 md:min-w-0">
            <div className="absolute left-8 right-8 top-5 h-0.5 bg-gray-200" />
            <div
              className="absolute left-8 top-5 h-0.5 bg-[#15803d]"
              style={{ width: workflowProgressWidth }}
            />
            {workflowSteps.map((step) => (
              <div key={step.label} className="relative z-10 flex flex-col items-center gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                    step.status === 'completed'
                      ? 'border-[#15803d] bg-[#15803d] text-white'
                      : step.status === 'current'
                        ? 'border-[#15803d] bg-white text-[#15803d] ring-4 ring-[#15803d]/20'
                        : 'border-gray-200 bg-white text-gray-400'
                  }`}
                >
                  {step.status === 'completed' ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : step.status === 'current' ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <span className="h-3 w-3 rounded-full bg-gray-200" aria-hidden />
                  )}
                </div>
                <span
                  className={`max-w-[80px] text-center text-xs font-medium leading-snug ${
                    step.status === 'completed'
                      ? 'text-[#15803d]'
                      : step.status === 'current'
                        ? 'text-gray-900'
                        : 'text-gray-400'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`${urnDetailsTheme.contentCard} border-amber-200/80 bg-amber-50/50`}>
        <div className="grid gap-4 xl:grid-cols-2">
          <RenewVendorQuickViewActionPanel
            urnStatus={urnStatus}
            paymentTabHref={paymentTabHref}
            showSubmitForReview={showSubmitForReview}
            canSubmitForReview={canSubmitForReview}
            isSubmittingReview={submittingReview}
            onSubmitForReview={handleSubmitForReviewClick}
          />
          <VendorActivityTimeline
            logs={activityLogs}
            loading={activityLogsLoading}
            urnStatus={urnStatus}
          />
        </div>
      </div>

      <VendorUrnSummaryMetricGrid>
        <VendorUrnSummaryMetric label="Category" value={categoryName} />
        <VendorUrnSummaryMetric
          label="Products"
          value={String(productsUnderUrnCount)}
          sub="Under this URN"
        />
        <VendorUrnSummaryMetric label="Renewal Fee" value={formatQuickViewAmount(renewalFee)} />
        <VendorUrnSummaryMetric label="Manufacturer" value={manufacturerName} />
        <VendorUrnSummaryMetric label="Documents" value={String(documentRows.length)} sub="Uploaded files" />
      </VendorUrnSummaryMetricGrid>

      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <VendorUrnContentCard title="Products List">
          <div className={urnDetailsTheme.tableWrap}>
            <table className="w-full min-w-[280px] table-fixed text-sm">
              <thead>
                <tr>
                  <th className={urnDetailsTheme.tableHeadCell}>Product EOI</th>
                  <th className={`${urnDetailsTheme.tableHeadCell} text-center`}>No of Units</th>
                  <th className={`${urnDetailsTheme.tableHeadCell} text-center`}>Status</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr className={urnDetailsTheme.tableRow}>
                    <td colSpan={3} className="px-4 py-6 text-center text-sm text-gray-500">
                      No products found
                    </td>
                  </tr>
                ) : (
                  products.map((item, idx) => {
                    const eoi = String(item.eoiNo ?? item.eoi_no ?? item.eoi ?? '—');
                    const product = String(item.productName ?? item.product_name ?? '');
                    const unitsFromRow = Number(
                      item.plantCount ?? item.hpUnits ?? item.manufacturingUnits ?? item.units ?? 0
                    );
                    const units =
                      Number.isFinite(unitsFromRow) && unitsFromRow > 0
                        ? unitsFromRow
                        : countUnitsForEoi(eoi, plants);
                    return (
                      <tr key={`${eoi}-${idx}`} className={urnDetailsTheme.tableRow}>
                        <td className="px-4 py-3">
                          <p className="text-[12px] font-semibold text-gray-700">{eoi}</p>
                          {product ? <p className="text-[11px] text-gray-500">{product}</p> : null}
                        </td>
                        <td className="px-4 py-3 text-center align-middle text-[12px] text-gray-700">
                          {units > 0 ? units : '—'}
                        </td>
                        <td className="px-4 py-3 text-center align-middle">
                          <div className="flex justify-center">
                            <StatusBadge variant={renewalStatusVariant}>{renewalStatusLabel}</StatusBadge>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-5 border-t border-gray-100 pt-5">
            <h4 className={`mb-3 ${urnDetailsTheme.cardTitle}`}>Documents List</h4>
            <div className={`${urnDetailsTheme.tableWrap} max-h-[320px] overflow-y-auto`}>
              {documentRows.length === 0 ? (
                <p className="p-4 text-center text-sm text-gray-500">No documents found.</p>
              ) : (
                <table className="w-full min-w-[520px] text-sm">
                  <thead className="sticky top-0 z-10">
                    <tr>
                      <th className={urnDetailsTheme.tableHeadCell}>File Name</th>
                      <th className={`${urnDetailsTheme.tableHeadCell} w-20 text-center`}>File</th>
                      <th className={urnDetailsTheme.tableHeadCell}>Parameter</th>
                      <th className={`${urnDetailsTheme.tableHeadCell} w-32`}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documentRows.map((row) => (
                      <tr key={row.id} className={urnDetailsTheme.tableRow}>
                        <td className="px-4 py-2">
                          <span className="block truncate font-semibold text-gray-800">{row.fileName}</span>
                        </td>
                        <td className="px-4 py-2 text-center">
                          {row.documentUrl ? (
                            <a
                              href={row.documentUrl}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex"
                            >
                              <span className="inline-flex h-10 w-10 items-center justify-center rounded-md text-gray-600 transition-colors hover:bg-gray-100">
                                <FileText size={18} className="text-gray-600" />
                              </span>
                            </a>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2">
                          <span className="block truncate text-gray-700">{row.parameter}</span>
                        </td>
                        <td className="px-4 py-2 text-gray-700">{row.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </VendorUrnContentCard>

        <VendorUrnContentCard title="Manufacturing Unit Details">
          <div className={`${urnDetailsTheme.tableWrap} max-h-[520px] overflow-x-auto overflow-y-auto`}>
            {manufacturingUnitGroups.length === 0 ? (
              <p className="p-4 text-center text-sm text-gray-500">No manufacturing units found</p>
            ) : (
              <table className="w-full min-w-[420px] text-sm">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={urnDetailsTheme.tableHeadCell}>EOI Number</th>
                    <th className={urnDetailsTheme.tableHeadCell}>Plant Name</th>
                    <th className={urnDetailsTheme.tableHeadCell}>Plant Location</th>
                    <th className={urnDetailsTheme.tableHeadCell}>State</th>
                  </tr>
                </thead>
                <tbody>
                  {manufacturingUnitGroups.flatMap((group) =>
                    group.units.map((unit, unitIdx) => (
                      <tr key={`${group.eoiNo}-unit-${unitIdx}`} className={urnDetailsTheme.tableRow}>
                        {unitIdx === 0 ? (
                          <td
                            rowSpan={group.units.length}
                            className="border-r border-gray-100 bg-gray-50/40 px-3 py-3 align-top sm:px-4"
                          >
                            <p className="text-[12px] font-semibold text-gray-900 sm:text-sm">{group.eoiNo}</p>
                            {group.productName && group.productName !== '—' ? (
                              <p className="mt-0.5 text-[11px] text-gray-500 sm:text-xs">{group.productName}</p>
                            ) : null}
                          </td>
                        ) : null}
                        <td className="px-3 py-2.5 text-[12px] font-medium text-gray-800 sm:px-4 sm:text-sm">
                          {unit.plantName || '—'}
                        </td>
                        <td className="px-3 py-2.5 text-[12px] text-gray-700 sm:px-4 sm:text-sm">
                          {unit.plantLocation || '—'}
                        </td>
                        <td className="px-3 py-2.5 text-[12px] text-gray-700 sm:px-4 sm:text-sm">
                          {unit.stateName || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </VendorUrnContentCard>
      </div>

      <ConfirmActionModal
        open={submitConfirmOpen}
        title="Confirm submission"
        description={
          <>
            Proceed to submit for final review? You won&apos;t be able to revert this.
          </>
        }
        confirmLabel="Submit"
        confirmVariant="primary"
        isLoading={submittingReview}
        loadingConfirmLabel="Please wait..."
        closeOnBackdropClick={!submittingReview}
        onCancel={() => {
          if (!submittingReview) setSubmitConfirmOpen(false);
        }}
        onConfirm={() => void runSubmitForReview()}
        overlayClassName="z-[110]"
      />
    </div>
  );
}
