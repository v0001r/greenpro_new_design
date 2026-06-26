import { resolveRenewalCycleId } from "@/lib/renew/renewCycleContext";
import { buildRenewUrnDetailsView } from "@/lib/renew/renewUrnDetailsView";
import type { RenewQuickViewData } from "@/lib/renew/renewQuickView.service";
import type { AdminRenewUrnDetailsResult } from "@/lib/renew/renewUrnDetails.service";

export type RenewPaymentRow = Record<string, unknown> & {
  paymentType?: string;
  payment_type?: string;
  renewalCycleId?: string;
  renewal_cycle_id?: string;
  feeType?: string;
  fee_type?: string;
  feeTypeLabel?: string;
  fee_type_label?: string;
  paymentStatus?: number;
  payment_status?: number;
  quoteAmount?: number;
  quotedAmount?: number;
  quote_amount?: number;
  quoted_amount?: number;
  quoteGstAmount?: number;
  quote_gst_amount?: number;
  quoteTdsAmount?: number;
  quote_tds_amount?: number;
  quoteTotal?: number;
  totalAmount?: number;
  quote_total?: number;
  total_amount?: number;
  paymentMode?: string;
  payment_mode?: string;
  paymentReferenceNo?: string;
  payment_reference_no?: string;
  proposalFile?: string;
  proposal_file?: string;
  paymentRejectionRemarks?: string;
  payment_rejection_remarks?: string;
  admin_payment_rejection_remarks?: string;
};

function toLower(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

function isRenewPaymentType(value: unknown): boolean {
  const s = toLower(value);
  return s === "renew" || s === "renewal" || s.includes("renew");
}

function isRenewPaymentRow(row: Record<string, unknown>): boolean {
  return (
    isRenewPaymentType(row.paymentType) ||
    isRenewPaymentType(row.payment_type) ||
    isRenewPaymentType(row.feeType) ||
    isRenewPaymentType(row.fee_type) ||
    isRenewPaymentType(row.feeTypeLabel) ||
    isRenewPaymentType(row.fee_type_label)
  );
}

function normalizeMongoIdString(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }
  if (typeof value === "object") {
    const rec = value as Record<string, unknown>;
    const nested = rec._id ?? rec.id ?? rec.$oid;
    if (nested != null) return String(nested).trim();
  }
  return String(value).trim();
}

export function readPaymentRenewalCycleId(row: Record<string, unknown> | null | undefined): string {
  if (!row) return "";
  return normalizeMongoIdString(row.renewalCycleId ?? row.renewal_cycle_id);
}

/** When active cycle is known, only accept payments tagged for that cycle (avoids stale prior-cycle rows). */
export function paymentMatchesRenewalCycle(
  row: Record<string, unknown>,
  renewalCycleId?: string | null
): boolean {
  const activeCycle = renewalCycleId?.trim();
  if (!activeCycle) return true;
  const rowCycle = readPaymentRenewalCycleId(row);
  if (!rowCycle) return false;
  return rowCycle.toLowerCase() === activeCycle.toLowerCase();
}

/** One untagged renew payment when cycle filter found nothing (legacy rows). */
function pickLegacyUntaggedRenewPayment(payments: unknown[]): RenewPaymentRow | null {
  const untagged = (payments ?? []).filter((p) => {
    if (!p || typeof p !== "object") return false;
    const rec = p as Record<string, unknown>;
    return isRenewPaymentRow(rec) && !readPaymentRenewalCycleId(rec);
  });
  if (untagged.length !== 1) return null;
  return untagged[0] as RenewPaymentRow;
}

export function pickRenewPaymentFromPayments(
  payments: unknown[] | null | undefined,
  renewalCycleId?: string | null
): RenewPaymentRow | null {
  if (!Array.isArray(payments)) return null;
  const row = payments.find((p) => {
    if (!p || typeof p !== "object") return false;
    const rec = p as Record<string, unknown>;
    return isRenewPaymentRow(rec) && paymentMatchesRenewalCycle(rec, renewalCycleId);
  });
  if (row && typeof row === "object") return row as RenewPaymentRow;
  // Legacy cycle-1 rows may lack renewalCycleId — only when no active cycle filter is set.
  if (!renewalCycleId?.trim()) return pickLegacyUntaggedRenewPayment(payments);
  return null;
}

export function readRenewPaymentAmount(row: RenewPaymentRow | null | undefined): number {
  if (!row) return 0;
  const n = Number(row.quoteTotal ?? row.totalAmount ?? row.quoteAmount ?? row.quotedAmount);
  return Number.isFinite(n) ? n : 0;
}

/** Cycle id for renew payment PATCH/POST — uses shared resolver plus current payment row. */
export function resolveRenewPaymentCycleId(
  renewalCycleId: string | null | undefined,
  payment: RenewPaymentRow | null | undefined,
  sources?: {
    urnDetails?: AdminRenewUrnDetailsResult | null;
    quickView?: RenewQuickViewData | null;
  }
): string {
  const fromPayment = readPaymentRenewalCycleId(payment);
  return (
    resolveRenewalCycleId((renewalCycleId ?? fromPayment) || null, {
      urnDetails: sources?.urnDetails,
      quickView: sources?.quickView as Record<string, unknown> | null,
    }) || fromPayment
  );
}

function collectRenewPaymentCandidates(
  details: AdminRenewUrnDetailsResult | null | undefined,
  quickView: RenewQuickViewData | null | undefined
): unknown[] {
  const seen = new Set<string>();
  const out: unknown[] = [];
  const push = (p: unknown) => {
    if (!p || typeof p !== "object") return;
    const rec = p as Record<string, unknown>;
    const key = String(rec._id ?? rec.id ?? rec.paymentId ?? rec.paymentReferenceNo ?? out.length);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(p);
  };
  const qv = quickView as Record<string, unknown> | undefined;
  if (qv?.payment && typeof qv.payment === "object") push(qv.payment);
  if (Array.isArray(quickView?.payments)) quickView.payments.forEach(push);
  const view = buildRenewUrnDetailsView(details);
  if (view?.payments) view.payments.forEach(push);
  return out;
}

export function pickRenewPaymentFromUrnDetails(
  details: AdminRenewUrnDetailsResult | null | undefined,
  renewalCycleId?: string | null
): RenewPaymentRow | null {
  const view = buildRenewUrnDetailsView(details, renewalCycleId);
  if (!view) return null;
  const single = (details?.rawRoot as Record<string, unknown> | undefined)?.payment;
  if (single && typeof single === "object") {
    const rec = single as Record<string, unknown>;
    if (isRenewPaymentRow(rec) && paymentMatchesRenewalCycle(rec, renewalCycleId)) {
      return single as RenewPaymentRow;
    }
  }
  return pickRenewPaymentFromPayments(view.payments, renewalCycleId);
}

/** Prefer renew details (authoritative), then quick-view fallback. */
export function resolveRenewPayment(
  details: AdminRenewUrnDetailsResult | null | undefined,
  quickView: RenewQuickViewData | null | undefined,
  renewalCycleId?: string | null
): RenewPaymentRow | null {
  const cycle =
    resolveRenewalCycleId(renewalCycleId, { urnDetails: details, quickView }) || undefined;
  return pickRenewPaymentFromUrnDetails(details, cycle) ?? pickRenewPayment(quickView, cycle);
}

/** Quick View renewal fee card — details + quick-view, scoped to active cycle. */
export function readRenewQuickViewFeeAmount(
  details: AdminRenewUrnDetailsResult | null | undefined,
  quickView: RenewQuickViewData | null | undefined,
  renewalCycleId?: string | null
): number {
  const cycle =
    resolveRenewalCycleId(renewalCycleId, { urnDetails: details, quickView }) ||
    renewalCycleId ||
    undefined;
  const row =
    resolveRenewPayment(details, quickView, cycle) ??
    pickRenewPaymentFromPayments(collectRenewPaymentCandidates(details, quickView), cycle);
  if (!row) return 0;
  return readRenewPaymentAmount(row);
}

export function pickRenewPayment(
  quickView: RenewQuickViewData | null | undefined,
  renewalCycleId?: string | null
): RenewPaymentRow | null {
  const single = quickView?.payment;
  if (single && typeof single === "object") {
    const rec = single as Record<string, unknown>;
    if (isRenewPaymentRow(rec) && paymentMatchesRenewalCycle(rec, renewalCycleId)) {
      return single as RenewPaymentRow;
    }
  }

  const fromArray = pickRenewPaymentFromPayments(quickView?.payments, renewalCycleId);
  if (fromArray) return fromArray;

  if (single && typeof single === "object" && renewalCycleId?.trim()) {
    const rec = single as Record<string, unknown>;
    if (isRenewPaymentRow(rec) && !readPaymentRenewalCycleId(rec)) {
      return single as RenewPaymentRow;
    }
  }

  return null;
}

/** Aligns with uncertified registration fee: pending until vendor uploads proof, then submitted for admin review. */
export function getPaymentStatusLabel(status?: number): string {
  switch (Number(status)) {
    case 0:
      return "Payment Generated";
    case 1:
      return "Pending";
    case 2:
      return "Payment Approved";
    case 3:
      return "Rejected";
    default:
      return "Unknown";
  }
}

/** Badge styling aligned with uncertified URN payment cards (`UrnProcessDetail`). */
export function getPaymentStatusPresentation(code: number): { label: string; className: string } {
  switch (Number(code)) {
    case 0:
      return {
        label: "Payment generated",
        className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
      };
    case 1:
      return {
        label: "Verification pending",
        className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
      };
    case 2:
      return {
        label: "Payment approved",
        className: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
      };
    case 3:
      return {
        label: "Payment rejected",
        className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
      };
    default:
      return {
        label: "Unknown",
        className: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
      };
  }
}

const POST_PAYMENTS_PATH =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_PAYMENTS_POST_PATH?.trim()) || "/payments";

function paymentsPatchByUrnPath(urnNo: string): string {
  const template =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_PATCH_PAYMENTS_BY_URN_PATH?.trim()) ||
    "/payments/{urn}";
  return template.replace(/\{urn\}/gi, encodeURIComponent(urnNo.trim()));
}

export { POST_PAYMENTS_PATH, paymentsPatchByUrnPath };
