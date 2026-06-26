"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Loader2 } from "lucide-react";
import { useRenewalContext } from "@/context/RenewalContext";
import { useRenewAdminProcessReview } from "@/context/RenewAdminProcessReviewContext";
import { useDocumentStreamContext } from "@/context/DocumentStreamContext";
import {
  UrnContentCard,
  UrnSummaryMetric,
  UrnSummaryMetricGrid,
} from "@/components/products/urn-details/UrnContentCard";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";
import { StatusBadge } from "@/components/ui/status-badge";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { resolveRenewAdminQuickActionContext } from "@/lib/renew/renewAdminQuickActions";
import { readRenewQuickViewFeeAmount, resolveRenewPayment } from "@/lib/renew/payments";
import { canUseRenewAdminQuickActionButtons, RENEW_URN_STATUS } from "@/lib/renew/urnStatus";
import { getRenewFlowStatusLabel } from "@/lib/renew/renewFlowStatus";
import {
  buildManufacturingUnitGroups,
  formatQuickViewAmount,
} from "@/lib/renew/quickViewHelpers";
import {
  getRenewWorkflowProgressWidth,
  getRenewWorkflowStepsByUrnStatus,
} from "@/lib/renew/renewWorkflowSteps";
import { CERTIFIED_PRODUCTS_LIST_HREF, RENEW_PROCESS_TABS, renewTabHref } from "@/lib/renew/constants";
import { nextAdminRoute } from "@/lib/adminBasePath";
import { buildRenewQuickViewDocumentRows } from "@/lib/renew/renewQuickViewDocuments";
import { ReadOnlyUrnAllDocumentsTable } from "@/components/products/uncertified/urn-process-blocks";
import {
  buildCertifiedEoiSet,
  filterPlantsToCertifiedEois,
  filterRenewEligibleProducts,
} from "@/lib/renew/renewEligibleProducts";
import {
  buildRenewUrnDetailsView,
} from "@/lib/renew/renewUrnDetailsView";
import { toast } from "@/lib/toast";
import {
  resendRenewToVendor,
  submitRenewForFinalReview,
} from "@/services/renew/renewUrnStatus.service";

import { formatQuickViewActivityName, formatQuickViewNextActivity } from "@/lib/activityLogDisplay";
import { resolveQuickViewTimelineLog } from "@/lib/quickViewActivityTimeline";
import {
  activityLogGetByUrnPath,
  extractActivityLogsPayload,
  extractQuickViewActivityFromResponse,
  sortActivityLogsChronologically,
  type UrnActivityLogItem,
} from "@/lib/urnActivityLog";

function countUnitsForEoi(eoi: string, plants: Array<Record<string, unknown>>): number {
  const key = eoi.trim();
  if (!key || key === "—") return 0;
  return plants.filter((p) => String(p.eoiNo ?? p.eoi_no ?? "").trim() === key).length;
}

function renewStatusBadgeVariant(urnStatus: number): "success" | "warning" | "default" | "info" {
  const status = Number(urnStatus);
  if (status === RENEW_URN_STATUS.VERIFICATION_COMPLETED) return "success";
  if (
    status === RENEW_URN_STATUS.PAYMENT_SUBMITTED ||
    status === RENEW_URN_STATUS.CHECK_PROCESS_FORMS ||
    status === RENEW_URN_STATUS.FINAL_VERIFICATION_PENDING
  ) {
    return "warning";
  }
  if (status === RENEW_URN_STATUS.PAYMENT_APPROVED || status === RENEW_URN_STATUS.VENDOR_RESPONSE_PENDING) {
    return "info";
  }
  return "default";
}

function formatActivityLogDate(value: unknown): string {
  if (!value) return "—";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function RenewQuickViewActivityTable({
  activity,
  responsibility,
  nextActivity,
  nextResponsibility,
  loading,
  history,
  historyLoading,
}: {
  activity: string;
  responsibility: string;
  nextActivity: string;
  nextResponsibility: string;
  loading: boolean;
  history: UrnActivityLogItem[];
  historyLoading: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className={urnDetailsTheme.tableWrap}>
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th className={urnDetailsTheme.tableHeadCell}>Timeline</th>
              <th className={urnDetailsTheme.tableHeadCell}>Activity Name</th>
              <th className={urnDetailsTheme.tableHeadCell}>Status</th>
              <th className={urnDetailsTheme.tableHeadCell}>Responsibility</th>
            </tr>
          </thead>
          <tbody className="text-gray-700 dark:text-gray-200">
            <tr className="border-t border-gray-100 dark:border-gray-800">
              <td className="px-4 py-3 font-semibold text-gray-900 dark:text-gray-100">Current Activity</td>
              <td className="px-4 py-3">{loading ? "Loading…" : activity}</td>
              <td className="px-4 py-3">
                <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  Done
                </span>
              </td>
              <td className="px-4 py-3">
                <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {responsibility || "—"}
                </span>
              </td>
            </tr>
            <tr className="border-t border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-800/20">
              <td className="px-4 py-3 font-semibold text-gray-900 dark:text-gray-100">Next Activity</td>
              <td className="px-4 py-3">{loading ? "Loading…" : nextActivity}</td>
              <td className="px-4 py-3">
                <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  Pending
                </span>
              </td>
              <td className="px-4 py-3">
                <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {nextResponsibility || "—"}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div>
        <h4 className="mb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">Activity Log</h4>
        <div className={`${urnDetailsTheme.tableWrap} max-h-56 overflow-y-auto`}>
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-800/90">
              <tr>
                <th className={urnDetailsTheme.tableHeadCell}>Date</th>
                <th className={urnDetailsTheme.tableHeadCell}>Activity</th>
                <th className={urnDetailsTheme.tableHeadCell}>Responsibility</th>
              </tr>
            </thead>
            <tbody className="text-gray-700 dark:text-gray-200">
              {historyLoading ? (
                <tr>
                  <td colSpan={3} className="px-4 py-4 text-center text-sm text-gray-500">
                    Loading activity log…
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-4 text-center text-sm text-gray-500">
                    No renewal activities recorded yet.
                  </td>
                </tr>
              ) : (
                history.map((row, index) => (
                  <tr
                    key={`renew-activity-${index}-${String(row.activity ?? "").slice(0, 24)}`}
                    className="border-t border-gray-100 dark:border-gray-800"
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-gray-500">
                      {formatActivityLogDate(row.created_at ?? row.createdAt)}
                    </td>
                    <td className="px-4 py-2.5">
                      {formatQuickViewActivityName(row.activity) || "—"}
                    </td>
                    <td className="px-4 py-2.5">{row.responsibility || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function QuickActionTwoPane({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div>{left}</div>
      <div>{right}</div>
    </div>
  );
}

export default function RenewQuickViewTab() {
  const router = useRouter();
  const { urnNo, urnStatus, renewalCycleId, quickView, urnDetails, refetchAll } = useRenewalContext();
  const {
    tabReviewData,
    tabReviewLoading,
    tabReviewQuickActions,
    requestConfirm,
    loadTabReviews,
    readOnly,
  } = useRenewAdminProcessReview();
  const documentStreamCtx = useDocumentStreamContext();
  const [urnPatchLoading, setUrnPatchLoading] = useState(false);
  const [activityLogsLoading, setActivityLogsLoading] = useState(false);
  const [activityLogs, setActivityLogs] = useState<UrnActivityLogItem[]>([]);
  const [latestActivity, setLatestActivity] = useState({
    activity: "—",
    responsibility: "—",
    nextActivity: "—",
    nextResponsibility: "—",
  });

  useEffect(() => {
    let cancelled = false;
    const path = activityLogGetByUrnPath(urnNo.trim());
    setActivityLogsLoading(true);
    void (async () => {
      try {
        const { data } = await api.get(path, { params: { page: 1, limit: 50 } });
        if (cancelled) return;
        const rows = extractActivityLogsPayload(data);
        setActivityLogs(sortActivityLogsChronologically(rows));
        const fromApi = extractQuickViewActivityFromResponse(data);
        const timeline =
          fromApi ??
          resolveQuickViewTimelineLog(rows, urnStatus) ??
          (rows.length > 0 ? rows[rows.length - 1] : null);
        setLatestActivity({
          activity: formatQuickViewActivityName(timeline?.activity) || "—",
          responsibility: String(timeline?.responsibility ?? "").trim() || "—",
          nextActivity:
            formatQuickViewNextActivity(timeline?.next_activity, {
              currentActivity: timeline?.activity,
              urnStatus,
            }) || "—",
          nextResponsibility: String(timeline?.next_responsibility ?? "").trim() || "—",
        });
      } catch {
        if (!cancelled) {
          setActivityLogs([]);
          setLatestActivity({
            activity: "—",
            responsibility: "—",
            nextActivity: "—",
            nextResponsibility: "—",
          });
        }
      } finally {
        if (!cancelled) setActivityLogsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [urnNo, urnStatus]);

  const detailsView = useMemo(
    () => buildRenewUrnDetailsView(urnDetails, renewalCycleId),
    [urnDetails, renewalCycleId]
  );

  const products = useMemo(() => {
    if (detailsView?.products.length) return detailsView.products;
    const raw = quickView?.products ?? quickView?.productList ?? quickView?.eois ?? [];
    const rows = (Array.isArray(raw) ? raw : []).map((item) => item as Record<string, unknown>);
    return filterRenewEligibleProducts(rows);
  }, [detailsView, quickView]);

  const rawProductDocuments = useMemo(() => {
    if (detailsView?.documents.length) return detailsView.documents;
    const raw = quickView?.all_renew_product_documents ?? quickView?.documents ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [detailsView, quickView]);

  const paymentsForDocuments = useMemo(() => {
    const list: unknown[] = [];
    const resolved = resolveRenewPayment(urnDetails, quickView, renewalCycleId);
    if (resolved) list.push(resolved);
    if (Array.isArray(detailsView?.payments)) list.push(...detailsView.payments);
    if (Array.isArray(quickView?.payments)) list.push(...quickView.payments);
    if (quickView?.payment && typeof quickView.payment === "object") list.push(quickView.payment);
    return list;
  }, [urnDetails, quickView, renewalCycleId, detailsView?.payments]);

  const documents = useMemo(
    () =>
      buildRenewQuickViewDocumentRows(
        rawProductDocuments,
        paymentsForDocuments,
        documentStreamCtx,
        renewalCycleId,
        urnStatus,
      ),
    [rawProductDocuments, paymentsForDocuments, documentStreamCtx, renewalCycleId, urnStatus]
  );

  const certifiedEoiKeys = useMemo(
    () => buildCertifiedEoiSet(products as Array<Record<string, unknown>>, urnDetails?.items),
    [products, urnDetails?.items]
  );

  const plants = useMemo(() => {
    const fromDetails = detailsView?.plants ?? [];
    const raw =
      fromDetails.length > 0
        ? fromDetails
        : quickView?.manufacturingUnitsSummary ??
          quickView?.manufacturingUnits ??
          quickView?.plants ??
          quickView?.plant_details ??
          [];
    const rows = (Array.isArray(raw) ? raw : []).map((item) => item as Record<string, unknown>);
    return filterPlantsToCertifiedEois(rows, certifiedEoiKeys);
  }, [detailsView?.plants, quickView, certifiedEoiKeys]);

  const renewPayment = useMemo(
    () => resolveRenewPayment(urnDetails, quickView, renewalCycleId),
    [urnDetails, quickView, renewalCycleId]
  );
  const renewalFeeDisplay = useMemo(
    () => formatQuickViewAmount(readRenewQuickViewFeeAmount(urnDetails, quickView, renewalCycleId)),
    [urnDetails, quickView, renewalCycleId]
  );
  const hasRenewPayment = Boolean(renewPayment);
  const renewPaymentStatus = Number(
    (renewPayment as Record<string, unknown> | null)?.paymentStatus ??
      (renewPayment as Record<string, unknown> | null)?.payment_status ??
      -1
  );

  const quickActionContext = useMemo(
    () =>
      resolveRenewAdminQuickActionContext(urnStatus, {
        hasRenewPayment,
        paymentStatus: renewPaymentStatus,
      }),
    [urnStatus, hasRenewPayment, renewPaymentStatus]
  );

  const workflowSteps = useMemo(
    () => getRenewWorkflowStepsByUrnStatus(urnStatus, { hasRenewPayment }),
    [urnStatus, hasRenewPayment]
  );
  const workflowProgressWidth = useMemo(() => getRenewWorkflowProgressWidth(urnStatus), [urnStatus]);

  const qv = (quickView ?? {}) as Record<string, unknown>;
  const categoryName = detailsView?.categoryName ?? String(
    (qv.category as Record<string, unknown> | undefined)?.categoryName ??
      (qv.category as Record<string, unknown> | undefined)?.name ??
      qv.categoryName ??
      "—"
  ).trim();

  const productDetails = useMemo(() => {
    if (detailsView?.productDetails && Object.keys(detailsView.productDetails).length > 0) {
      return detailsView.productDetails;
    }
    return (qv.product_details ?? qv.productDetails ?? products[0] ?? {}) as Record<string, unknown>;
  }, [detailsView, qv, products]);

  const manufacturingUnitGroups = useMemo(
    () =>
      buildManufacturingUnitGroups({
        plants,
        products: products as Array<Record<string, unknown>>,
        defaultEoi: String(productDetails.eoiNo ?? productDetails.eoi_no ?? "—"),
        defaultProductName: String(productDetails.productName ?? productDetails.product_name ?? "—"),
      }),
    [plants, products, productDetails]
  );

  const urnStatusNum = Number(urnStatus);

  const renewalStatusLabel = useMemo(() => getRenewFlowStatusLabel(urnStatus), [urnStatus]);
  const renewalStatusVariant = useMemo(() => renewStatusBadgeVariant(urnStatusNum), [urnStatusNum]);

  const manufacturerName =
    detailsView?.manufacturerName ??
    String(
      qv.manufacturerName ??
        qv.manufacturer_name ??
        (qv.manufacturer as Record<string, unknown> | undefined)?.manufacturerName ??
        urnDetails?.items?.[0]?.manufacturer?.manufacturerName ??
        "—"
    );

  const atCheckProcessForms = urnStatusNum === RENEW_URN_STATUS.CHECK_PROCESS_FORMS;
  const quickActionButtonsStage = canUseRenewAdminQuickActionButtons(urnStatusNum);
  const showAdminReviewPanel = true;
  const showPaymentPrimaryAction =
    quickActionContext.mode === "generate-payment" ||
    quickActionContext.mode === "review-payment" ||
    (quickActionContext.mode === "open-payment" && Boolean(quickActionContext.primaryButtonLabel)) ||
    (quickActionContext.mode === "info" && Boolean(quickActionContext.primaryButtonLabel));

  const openPaymentTab = () => {
    const paymentTab = RENEW_PROCESS_TABS.find((tab) => tab.id === "payment");
    if (!paymentTab) return;
    const href = renewTabHref(urnNo, paymentTab);
    const cycle = renewalCycleId?.trim();
    const url = cycle ? `${href}?renewalCycleId=${encodeURIComponent(cycle)}` : href;
    const nextUrl = nextAdminRoute(url);
    router.prefetch(nextUrl);
    router.push(nextUrl);
  };

  const handleResendToVendor = async () => {
    const confirmed = await requestConfirm({
      title: "Resend to vendor",
      description: "Are you sure you want to resend to vendor? You won't be able to revert this.",
      confirmLabel: "Resend",
      confirmVariant: "danger",
    });
    if (!confirmed) return;
    setUrnPatchLoading(true);
    try {
      await resendRenewToVendor({ urnNo, renewalCycleId });
      toast.success("Submission resent to vendor.");
      await refetchAll();
      await loadTabReviews();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || "Failed to update renewal status");
    } finally {
      setUrnPatchLoading(false);
    }
  };

  const handleSubmitForFinalReview = async () => {
    const confirmed = await requestConfirm({
      title: "Submit for final review",
      description: "Proceed to submit for final review? You won't be able to revert this.",
      confirmLabel: "Submit",
      confirmVariant: "primary",
    });
    if (!confirmed) return;
    setUrnPatchLoading(true);
    try {
      await submitRenewForFinalReview({ urnNo, renewalCycleId });
      toast.success("Renewal completed successfully.");
      router.push(nextAdminRoute(CERTIFIED_PRODUCTS_LIST_HREF));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || "Failed to complete renewal");
    } finally {
      setUrnPatchLoading(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <div className={urnDetailsTheme.contentCard}>
        <h3 className={`mb-4 ${urnDetailsTheme.cardTitle}`}>Renewal Workflow Progress</h3>
        <div className="-mx-1 overflow-x-auto pb-2">
          <div className="relative flex min-w-[640px] items-center justify-between px-1 md:min-w-0">
            <div className="absolute left-8 right-8 top-5 h-0.5 bg-gray-200 dark:bg-gray-700" />
            <div
              className="absolute left-8 top-5 h-0.5 bg-[#15803d]"
              style={{ width: workflowProgressWidth }}
            />
            {workflowSteps.map((step) => (
              <div key={step.label} className="relative z-10 flex flex-col items-center gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                    step.status === "completed"
                      ? "border-[#15803d] bg-[#15803d] text-white"
                      : step.status === "current"
                        ? "border-[#15803d] bg-white text-[#15803d] ring-4 ring-[#15803d]/20 dark:bg-gray-900"
                        : "border-gray-200 bg-white text-gray-400 dark:border-gray-700 dark:bg-gray-900"
                  }`}
                >
                  {step.status === "completed" ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : step.status === "current" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <span className="h-3 w-3 rounded-full bg-gray-200 dark:bg-gray-600" aria-hidden />
                  )}
                </div>
                <span
                  className={`max-w-[80px] text-center text-xs font-medium leading-snug ${
                    step.status === "completed"
                      ? "text-[#15803d]"
                      : step.status === "current"
                        ? "text-gray-900 dark:text-gray-100"
                        : "text-gray-400"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showAdminReviewPanel ? (
        <div className={`${urnDetailsTheme.contentCard} border-amber-200/80 bg-amber-50/50 dark:border-amber-900/60 dark:bg-amber-950/25`}>
          <QuickActionTwoPane
            left={
              <>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="inline-block rounded-full bg-amber-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900 dark:bg-amber-900/50 dark:text-amber-100">
                    {quickActionContext.stageLabel}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                    Status: {quickActionContext.statusLabel}
                  </span>
                </div>
                <p className="mb-3 max-w-3xl text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                  {quickActionContext.message}
                </p>
                {quickActionButtonsStage ? (
                  tabReviewData?.summary ? (
                    <p className="mb-5 text-sm text-gray-700 dark:text-gray-300">
                      Review progress:{" "}
                      <strong>
                        {tabReviewData.summary.approved + tabReviewData.summary.rejected} /{" "}
                        {tabReviewData.summary.totalRequired}
                      </strong>{" "}
                      decided ({tabReviewData.summary.pending} pending
                      {tabReviewData.summary.rejected > 0
                        ? `, ${tabReviewData.summary.rejected} rejected`
                        : ""}
                      ).
                    </p>
                  ) : tabReviewLoading ? (
                    <p className="mb-5 text-sm text-gray-500 dark:text-gray-400">Loading section reviews…</p>
                  ) : (
                    <p className="mb-5 text-sm text-amber-800 dark:text-amber-200">
                      Complete reviews on each process tab before continuing.
                    </p>
                  )
                ) : null}
                <div className="flex flex-wrap gap-3">
                  {showPaymentPrimaryAction ? (
                    <Button
                      type="button"
                      variant={quickActionContext.mode === "generate-payment" ? "primary" : "outline"}
                      size="sm"
                      className="min-w-[200px]"
                      disabled={readOnly}
                      onClick={openPaymentTab}
                    >
                      {quickActionContext.primaryButtonLabel ?? "Open Payment tab"}
                    </Button>
                  ) : null}
                  {quickActionButtonsStage ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        className="min-w-[160px] border-red-300 bg-red-600 text-white hover:bg-red-700 dark:border-red-800 dark:bg-red-600 dark:hover:bg-red-700"
                        disabled={
                          readOnly ||
                          urnPatchLoading ||
                          tabReviewLoading ||
                          !atCheckProcessForms ||
                          tabReviewQuickActions.disableBoth ||
                          !tabReviewQuickActions.enableResend
                        }
                        onClick={() => void handleResendToVendor()}
                      >
                        Resend to Vendor
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        className="min-w-[200px]"
                        disabled={
                          readOnly ||
                          urnPatchLoading ||
                          tabReviewLoading ||
                          !atCheckProcessForms ||
                          tabReviewQuickActions.disableBoth ||
                          !tabReviewQuickActions.enableSubmitFinal
                        }
                        onClick={() => void handleSubmitForFinalReview()}
                      >
                        Submit for Final Review
                      </Button>
                    </>
                  ) : null}
                </div>
              </>
            }
            right={
              <RenewQuickViewActivityTable
                activity={latestActivity.activity}
                responsibility={latestActivity.responsibility}
                nextActivity={latestActivity.nextActivity}
                nextResponsibility={latestActivity.nextResponsibility}
                loading={activityLogsLoading}
                history={activityLogs}
                historyLoading={activityLogsLoading}
              />
            }
          />
        </div>
      ) : null}

      <UrnSummaryMetricGrid>
        <UrnSummaryMetric label="Category" value={categoryName} />
        <UrnSummaryMetric
          label="Products"
          value={String(products.length > 0 ? products.length : 1)}
          sub="Under this URN"
        />
        <UrnSummaryMetric label="Renewal Fee" value={renewalFeeDisplay} />
        <UrnSummaryMetric label="Manufacturer" value={String(manufacturerName)} />
        <UrnSummaryMetric label="Documents" value={String(documents.length)} sub="Uploaded files" />
      </UrnSummaryMetricGrid>

      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <UrnContentCard title="Products List">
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
                  products.map((item, index) => {
                    const row = item as Record<string, unknown>;
                    const eoi = String(row.eoiNo ?? row.eoi_no ?? row.eoi ?? "—");
                    const product = String(row.productName ?? row.product_name ?? "");
                    const unitsFromRow = Number(
                      row.plantCount ?? row.hpUnits ?? row.manufacturingUnits ?? row.units ?? 0
                    );
                    const units =
                      Number.isFinite(unitsFromRow) && unitsFromRow > 0
                        ? unitsFromRow
                        : countUnitsForEoi(eoi, plants);
                    return (
                      <tr key={`quick-p-${eoi}-${index}`} className={urnDetailsTheme.tableRow}>
                        <td className="px-4 py-3">
                          <p className="text-[12px] font-semibold text-gray-700 dark:text-gray-300">{eoi}</p>
                          {product ? <p className="text-[11px] text-gray-500">{product}</p> : null}
                        </td>
                        <td className="px-4 py-3 text-center align-middle text-[12px] text-gray-700 dark:text-gray-300">
                          {units > 0 ? units : "—"}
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

          <div className="mt-5 border-t border-gray-100 pt-5 dark:border-gray-800">
            <h4 className={`mb-3 ${urnDetailsTheme.cardTitle}`}>Documents List</h4>
            <div className={`${urnDetailsTheme.tableWrap} max-h-[320px] overflow-y-auto`}>
              {documents.length === 0 ? (
                <p className="p-4 text-center text-sm text-gray-500">No documents found.</p>
              ) : (
                <ReadOnlyUrnAllDocumentsTable
                  rows={documents}
                  emptyLabel="No documents found"
                  hideNameMetadata
                />
              )}
            </div>
          </div>
        </UrnContentCard>

        <UrnContentCard title="Manufacturing Unit Details">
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
                            className="border-r border-gray-100 bg-gray-50/40 px-3 py-3 align-top sm:px-4 dark:border-gray-800 dark:bg-gray-800/30"
                          >
                            <p className="text-[12px] font-semibold text-gray-900 sm:text-sm dark:text-gray-100">
                              {group.eoiNo}
                            </p>
                            {group.productName && group.productName !== "—" ? (
                              <p className="mt-0.5 text-[11px] text-gray-500 sm:text-xs">{group.productName}</p>
                            ) : null}
                          </td>
                        ) : null}
                        <td className="px-3 py-2.5 text-[12px] font-medium text-gray-800 sm:px-4 sm:text-sm dark:text-gray-200">
                          {unit.plantName || "—"}
                        </td>
                        <td className="px-3 py-2.5 text-[12px] text-gray-700 sm:px-4 sm:text-sm dark:text-gray-300">
                          {unit.plantLocation || "—"}
                        </td>
                        <td className="px-3 py-2.5 text-[12px] text-gray-700 sm:px-4 sm:text-sm dark:text-gray-300">
                          {unit.stateName || "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </UrnContentCard>
      </div>
    </div>
  );
}
