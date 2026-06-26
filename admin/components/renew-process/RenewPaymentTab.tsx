"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import axios from "axios";
import { toast } from "@/lib/toast";
import { Loader2 } from "lucide-react";
import { PaymentRejectRemarksModal } from "@/components/payment/PaymentRejectRemarksModal";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useRenewalContext } from "@/context/RenewalContext";
import { useRenewAdminProcessReview } from "@/context/RenewAdminProcessReviewContext";
import {
  computeAutoGstTdsFromQuote,
  computeRegistrationFormTotal,
  isValidMoneyInput,
  parseMoneyInput,
  REGISTRATION_PROPOSAL_ACCEPT,
} from "@/lib/registrationFeeForm";
import { resolveClientApiUrl } from "@/lib/api";
import { formatRenewPaymentApproveError } from "@/lib/renew/ensureRenewProductPerformance";
import { isAxiosTimeoutError } from "@/lib/renew/renewMutationTimeout";
import {
  getPaymentStatusPresentation,
  paymentsPatchByUrnPath,
  pickRenewPayment,
  POST_PAYMENTS_PATH,
  resolveRenewPayment,
  resolveRenewPaymentCycleId,
} from "@/lib/renew/payments";
import { PAYMENT_FILE_FIELD_KEYS, pickPaymentFileRef, resolveUploadFileUrl } from "@/lib/uploadFileUrl";
import { patchRenewPaymentByUrn } from "@/lib/renew/renewPaymentPatch";
import { requireRenewalCycleId } from "@/lib/renew/renewCycleContext";
import { RENEW_URN_STATUS } from "@/lib/renew/urnStatus";
import { approveRenewPaymentUrnStatus, patchRenewUrnStatus } from "@/services/renew/renewUrnStatus.service";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";
import { UrnReadOnlyAmountField } from "@/components/products/uncertified/urnProcessPrimitives";

function formatAmount(value?: number | string): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pickAmount(row: Record<string, unknown> | null | undefined, keys: string[]): number | undefined {
  if (!row) return undefined;
  for (const key of keys) {
    const n = Number(row[key]);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function pickText(row: Record<string, unknown> | null | undefined, keys: string[]): string {
  if (!row) return "—";
  for (const key of keys) {
    const value = String(row[key] ?? "").trim();
    if (value) return value;
  }
  return "—";
}

function pickPaymentFileWithFallback(
  primary: Record<string, unknown> | null | undefined,
  fallback: Record<string, unknown> | null | undefined,
  keys: readonly string[]
): string | undefined {
  const fromPrimary = pickPaymentFileRef(primary ?? {}, keys);
  if (fromPrimary) return fromPrimary;
  const fromFallback = pickPaymentFileRef(fallback ?? {}, keys);
  return fromFallback || undefined;
}

function fileBasename(path: string): string {
  const normalized = path.replace(/\\/g, "/");
  const segment = normalized.split("/").filter(Boolean).pop();
  return segment || path;
}

function renderPaymentRow(label: string, value: ReactNode) {
  return (
    <div
      key={label}
      className="grid grid-cols-1 items-start gap-x-2 gap-y-0.5 sm:grid-cols-[minmax(0,11rem)_1fr]"
    >
      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{label}</span>
      <div className="min-w-0 break-words text-sm text-gray-600 dark:text-gray-300">
        <span className="hidden sm:inline">: </span>
        {value}
      </div>
    </div>
  );
}

function renderPaymentFileValue(raw: unknown) {
  const path =
    typeof raw === "string"
      ? raw.trim()
      : raw && typeof raw === "object"
        ? pickPaymentFileRef(raw as Record<string, unknown>, [
            "url",
            "href",
            "path",
            "location",
            "fileUrl",
            "file_url",
          ])
        : "";
  if (!path) return <span>No file uploaded</span>;
  const href = resolveUploadFileUrl(path);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all font-medium text-blue-600 hover:underline dark:text-blue-400"
    >
      {fileBasename(path)}
    </a>
  );
}

function renderPaymentLoadingCard(message = "Loading renewal payment…") {
  return (
    <div className={`${urnDetailsTheme.contentCard} min-w-0 space-y-4 overflow-hidden md:max-w-2xl`}>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Renewal Fee</h3>
      <div className="flex items-center gap-2 py-6 text-sm text-gray-600 dark:text-gray-400">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        {message}
      </div>
    </div>
  );
}

export default function RenewPaymentTab() {
  const {
    urnNo,
    renewalCycleId,
    quickView,
    urnDetails,
    refetchAll,
    detailsLoading,
    quickViewLoading,
  } = useRenewalContext();
  const { requestConfirm } = useRenewAdminProcessReview();
  const effectiveRenewalCycleId = useMemo(
    () =>
      resolveRenewPaymentCycleId(renewalCycleId, null, { urnDetails, quickView }) ||
      renewalCycleId,
    [renewalCycleId, urnDetails, quickView]
  );
  const cycleForPick = effectiveRenewalCycleId || renewalCycleId;
  const renewPayment = useMemo(
    () => resolveRenewPayment(urnDetails, quickView, cycleForPick),
    [urnDetails, quickView, cycleForPick]
  );
  const quickViewPayment = useMemo(
    () => pickRenewPayment(quickView, cycleForPick),
    [quickView, cycleForPick]
  );

  const resolvedRenewalCycleId = useMemo(
    () =>
      resolveRenewPaymentCycleId(renewalCycleId, renewPayment, { urnDetails, quickView }) ||
      effectiveRenewalCycleId,
    [renewalCycleId, renewPayment, urnDetails, quickView, effectiveRenewalCycleId]
  );
  const renewPaymentRow = renewPayment as Record<string, unknown> | null;

  const [quoteAmount, setQuoteAmount] = useState("");
  const [proposalFile, setProposalFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [patching, setPatching] = useState(false);
  const [paymentRejectRemarksOpen, setPaymentRejectRemarksOpen] = useState(false);
  const [paymentRejectRemarksDraft, setPaymentRejectRemarksDraft] = useState("");
  const [paymentRejectRemarksError, setPaymentRejectRemarksError] = useState<string | null>(null);
  const [optimisticPaymentPatch, setOptimisticPaymentPatch] = useState<Record<string, unknown> | null>(
    null
  );
  const paymentRejectResolveRef = useRef<((remarks: string | null) => void) | null>(null);

  const displayPayment = useMemo(() => {
    if (!renewPayment) return null;
    if (!optimisticPaymentPatch) return renewPayment;
    return { ...renewPayment, ...optimisticPaymentPatch };
  }, [renewPayment, optimisticPaymentPatch]);

  const displayPaymentRow = displayPayment as Record<string, unknown> | null;

  const promptPaymentRejectionRemarks = (): Promise<string | null> =>
    new Promise((resolve) => {
      paymentRejectResolveRef.current = resolve;
      setPaymentRejectRemarksDraft("");
      setPaymentRejectRemarksError(null);
      setPaymentRejectRemarksOpen(true);
    });

  const closePaymentRejectRemarks = (remarks: string | null) => {
    paymentRejectResolveRef.current?.(remarks);
    paymentRejectResolveRef.current = null;
    setPaymentRejectRemarksOpen(false);
    setPaymentRejectRemarksDraft("");
    setPaymentRejectRemarksError(null);
  };

  const autoGstTds = useMemo(() => computeAutoGstTdsFromQuote(quoteAmount), [quoteAmount]);
  const formTotal = computeRegistrationFormTotal(quoteAmount, autoGstTds.gst, autoGstTds.tds);
  const awaitingWorkspace = urnDetails === null && quickView === null;
  const paymentLoading =
    awaitingWorkspace && (detailsLoading || quickViewLoading);
  const paymentStatus = Number(
    displayPaymentRow?.paymentStatus ?? displayPaymentRow?.payment_status ?? -1
  );
  const canCreate = !paymentLoading && !submitting && !patching && !renewPayment;
  const canApproveReject = paymentStatus === 1;
  const paymentRejectionRemarks = String(
    displayPayment?.paymentRejectionRemarks ??
      displayPayment?.payment_rejection_remarks ??
      displayPayment?.admin_payment_rejection_remarks ??
      ""
  ).trim();

  const handleCreateRenewPayment = async () => {
    if (!isValidMoneyInput(quoteAmount) || parseMoneyInput(quoteAmount) <= 0) {
      toast.error("Quoted amount must be a valid number greater than 0.");
      return;
    }
    if (formTotal <= 0) {
      toast.error("Total amount must be greater than 0.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = new FormData();
      payload.append("urnNo", urnNo);
      if (!resolvedRenewalCycleId) {
        toast.error(
          "Renewal cycle is not loaded. Refresh the page before creating the renewal fee."
        );
        return;
      }
      payload.append("renewalCycleId", resolvedRenewalCycleId);
      payload.append("paymentType", "renew");
      payload.append("quoteAmount", String(parseMoneyInput(quoteAmount)));
      payload.append("quoteGstAmount", String(parseMoneyInput(autoGstTds.gst)));
      payload.append("quoteTdsAmount", String(parseMoneyInput(autoGstTds.tds)));
      payload.append("quoteTotal", String(formTotal));
      if (proposalFile) payload.append("proposal_file", proposalFile);
      await api.post(resolveClientApiUrl(POST_PAYMENTS_PATH), payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Renewal fee created.");
      setQuoteAmount("");
      setProposalFile(null);
      await refetchAll();
    } catch (e) {
      if (axios.isAxiosError(e)) toast.error(String(e.response?.data?.message ?? e.message));
      else toast.error("Failed to create renewal payment.");
    } finally {
      setSubmitting(false);
    }
  };

  const patchRenewPaymentStatus = async (status: 2 | 3) => {
    let paymentRejectionRemarks: string | undefined;
    if (status === 3) {
      const remarks = await promptPaymentRejectionRemarks();
      if (!remarks) return;
      paymentRejectionRemarks = remarks;
    } else {
      const confirmed = await requestConfirm({
        title: "Approve payment",
        description: "Proceed to approve this renewal payment?",
        confirmLabel: "Approve",
        confirmVariant: "primary",
      });
      if (!confirmed) return;
    }

    let cycleId: string;
    try {
      cycleId = requireRenewalCycleId(resolvedRenewalCycleId, "approving renewal payment");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Renewal cycle is not loaded.");
      return;
    }

    const paymentId = String(
      renewPaymentRow?.id ?? renewPaymentRow?._id ?? renewPaymentRow?.paymentId ?? ""
    ).trim();

    try {
      setPatching(true);
      await patchRenewPaymentByUrn({
        urnNo,
        renewalCycleId: cycleId,
        paymentStatus: status,
        paymentId: paymentId || undefined,
        paymentRejectionRemarks,
      });
      if (status === 2) {
        try {
          await approveRenewPaymentUrnStatus({ urnNo, renewalCycleId: cycleId });
        } catch (urnStatusErr) {
          // PATCH /payments already runs onRenewPaymentApproved — urn may already be 14.
          if (!axios.isAxiosError(urnStatusErr)) throw urnStatusErr;
          const urnMsg = String(
            (urnStatusErr.response?.data as { message?: string })?.message ?? urnStatusErr.message
          );
          if (!/unchanged|already|status unchanged/i.test(urnMsg)) {
            throw urnStatusErr;
          }
        }
      } else {
        await patchRenewUrnStatus({
          urnNo,
          renewalCycleId: cycleId,
          updateStatusTo: RENEW_URN_STATUS.PAYMENT_SUBMITTED,
        });
      }
      if (status === 2) {
        toast.success("Renewal payment approved.");
      } else {
        toast.error("Renewal payment rejected.");
      }
      setOptimisticPaymentPatch({
        paymentStatus: status,
        payment_status: status,
        ...(status === 3 && paymentRejectionRemarks
          ? {
              paymentRejectionRemarks,
              payment_rejection_remarks: paymentRejectionRemarks,
              admin_payment_rejection_remarks: paymentRejectionRemarks,
            }
          : status === 2
            ? {
                paymentRejectionRemarks: "",
                payment_rejection_remarks: "",
                admin_payment_rejection_remarks: "",
              }
            : {}),
      });
      try {
        await refetchAll();
      } catch (refetchErr) {
        if (isAxiosTimeoutError(refetchErr)) {
          toast.info("Payment updated. Refresh the page if details do not update immediately.");
        }
      }
      setOptimisticPaymentPatch(null);
    } catch (e) {
      if (axios.isAxiosError(e)) {
        const raw = String((e.response?.data as { message?: string })?.message ?? e.message);
        toast.error(formatRenewPaymentApproveError(raw));
      } else {
        toast.error("Failed to update renewal payment.");
      }
    } finally {
      setPatching(false);
    }
  };

  if (paymentLoading || submitting || patching) {
    return renderPaymentLoadingCard(
      submitting
        ? "Saving renewal payment…"
        : patching
          ? "Updating payment status…"
          : "Loading renewal payment…"
    );
  }

  if (canCreate) {
    return (
      <div className={`${urnDetailsTheme.contentCard} min-w-0 space-y-4 overflow-hidden md:max-w-2xl`}>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Renewal Fee</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Create the renewal fee proposal for the vendor to review and pay.
        </p>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-gray-500">
              Supporting document (optional)
            </label>
            <input
              type="file"
              accept={REGISTRATION_PROPOSAL_ACCEPT}
              className="block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950"
              onChange={(e) => setProposalFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-gray-500">Quoted amount</label>
            <input
              type="text"
              value={quoteAmount}
              onChange={(e) => setQuoteAmount(e.target.value)}
              className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm dark:border-gray-700 dark:bg-gray-950"
            />
          </div>
          <UrnReadOnlyAmountField label="GST amount" value={autoGstTds.gst} />
          <UrnReadOnlyAmountField label="TDS amount" value={autoGstTds.tds} />
          <UrnReadOnlyAmountField label="Total amount" value={String(formTotal)} />
          <Button type="button" variant="primary" size="sm" disabled={submitting} onClick={() => void handleCreateRenewPayment()}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit"}
          </Button>
        </div>
      </div>
    );
  }

  if (!displayPayment) {
    return (
      <div className={`${urnDetailsTheme.contentCard} min-w-0 space-y-3 overflow-hidden md:max-w-2xl`}>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Renewal Fee</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Renewal payment details are unavailable. Refresh the page or try again shortly.
        </p>
      </div>
    );
  }

  const statusBadge = getPaymentStatusPresentation(paymentStatus);
  const proposalRaw = pickPaymentFileWithFallback(
    displayPaymentRow,
    quickViewPayment as Record<string, unknown> | null,
    PAYMENT_FILE_FIELD_KEYS.proposal
  );
  const tdsRaw = pickPaymentFileWithFallback(
    displayPaymentRow,
    quickViewPayment as Record<string, unknown> | null,
    PAYMENT_FILE_FIELD_KEYS.tds
  );
  const chequeRaw = pickPaymentFileWithFallback(
    displayPaymentRow,
    quickViewPayment as Record<string, unknown> | null,
    PAYMENT_FILE_FIELD_KEYS.cheque
  );
  const showPaymentProofDetails = paymentStatus >= 1;

  return (
    <>
    <div className={`${urnDetailsTheme.contentCard} min-w-0 space-y-4 overflow-hidden md:max-w-2xl`}>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Renewal Fee</h3>
      <div className="min-w-0 space-y-3">
        {renderPaymentRow(
          "Supporting document",
          proposalRaw ? renderPaymentFileValue(proposalRaw) : <span>No file uploaded</span>
        )}
        {renderPaymentRow(
          "Quoted amount",
          formatAmount(pickAmount(displayPaymentRow, ["quoteAmount", "quotedAmount", "quote_amount", "quoted_amount"]))
        )}
        {renderPaymentRow(
          "GST amount",
          formatAmount(pickAmount(displayPaymentRow, ["quoteGstAmount", "quote_gst_amount"]))
        )}
        {renderPaymentRow(
          "TDS amount",
          formatAmount(pickAmount(displayPaymentRow, ["quoteTdsAmount", "quote_tds_amount"]))
        )}
        {renderPaymentRow(
          "Total amount",
          formatAmount(pickAmount(displayPaymentRow, ["quoteTotal", "totalAmount", "quote_total", "total_amount"]))
        )}
        <div className="grid grid-cols-1 items-start gap-x-2 gap-y-1 sm:grid-cols-[minmax(0,11rem)_1fr]">
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Status</span>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="hidden text-sm text-gray-600 dark:text-gray-300 sm:inline">:</span>
            <span
              className={cn("rounded-full px-2.5 py-1 text-xs font-semibold uppercase", statusBadge.className)}
            >
              {statusBadge.label}
            </span>
            {canApproveReject ? (
              <div className="inline-flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  className="whitespace-nowrap bg-[#28a745] hover:bg-[#218838]"
                  disabled={patching}
                  onClick={() => void patchRenewPaymentStatus(2)}
                >
                  {patching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Approve"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="whitespace-nowrap border-red-300 bg-red-600 text-white hover:bg-red-700 dark:border-red-800"
                  disabled={patching}
                  onClick={() => void patchRenewPaymentStatus(3)}
                >
                  Reject
                </Button>
              </div>
            ) : null}
          </div>
        </div>
        {paymentStatus === 3 && paymentRejectionRemarks
          ? renderPaymentRow(
              "Payment rejection remarks",
              <span className="whitespace-pre-wrap">{paymentRejectionRemarks}</span>
            )
          : null}
        {showPaymentProofDetails ? (
          <>
            {renderPaymentRow("Payment mode", pickText(displayPaymentRow, ["paymentMode", "payment_mode"]))}
            {renderPaymentRow(
              "Reference no.",
              pickText(displayPaymentRow, ["paymentReferenceNo", "payment_reference_no", "referenceNo", "referenceNumber"])
            )}
            {renderPaymentRow("TDS file", renderPaymentFileValue(tdsRaw))}
            {chequeRaw ? renderPaymentRow("Cheque / DD file", renderPaymentFileValue(chequeRaw)) : null}
          </>
        ) : null}
      </div>
    </div>
    <PaymentRejectRemarksModal
      open={paymentRejectRemarksOpen}
      draft={paymentRejectRemarksDraft}
      error={paymentRejectRemarksError}
      isLoading={patching}
      onDraftChange={(value) => {
        setPaymentRejectRemarksDraft(value);
        if (paymentRejectRemarksError) setPaymentRejectRemarksError(null);
      }}
      onCancel={() => closePaymentRejectRemarks(null)}
      onConfirm={() => {
        const remarks = paymentRejectRemarksDraft.trim();
        if (!remarks) {
          setPaymentRejectRemarksError("Rejection remarks are required");
          return;
        }
        closePaymentRejectRemarks(remarks);
      }}
    />
    </>
  );
}
