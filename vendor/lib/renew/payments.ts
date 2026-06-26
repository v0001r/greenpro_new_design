import { resolveRenewalCycleId } from '@/lib/renew/renewCycleContext';
import type { RenewQuickViewData } from '@/services/renew/renewQuickView.service';
import type { VendorRenewUrnDetailsResult } from '@/services/renew/renewUrnDetails.service';
import { buildRenewUrnDetailsView } from '@/lib/renew/renewUrnDetailsView';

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
};

function toLower(value: unknown): string {
  return String(value ?? '').trim().toLowerCase();
}

function isRenewPaymentType(value: unknown): boolean {
  const s = toLower(value);
  return s === 'renew' || s === 'renewal' || s.includes('renew');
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

export function readPaymentRenewalCycleId(row: Record<string, unknown> | null | undefined): string {
  if (!row) return '';
  return String(row.renewalCycleId ?? row.renewal_cycle_id ?? '').trim();
}

export function paymentMatchesRenewalCycle(
  row: Record<string, unknown>,
  renewalCycleId?: string | null
): boolean {
  const activeCycle = renewalCycleId?.trim();
  if (!activeCycle) return true;
  const rowCycle = readPaymentRenewalCycleId(row);
  if (!rowCycle) return false;
  return rowCycle === activeCycle;
}

/** One untagged renew payment when cycle filter found nothing (legacy rows). */
function pickLegacyUntaggedRenewPayment(payments: unknown[]): RenewPaymentRow | null {
  const untagged = (payments ?? []).filter((p) => {
    if (!p || typeof p !== 'object') return false;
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
    if (!p || typeof p !== 'object') return false;
    const rec = p as Record<string, unknown>;
    return isRenewPaymentRow(rec) && paymentMatchesRenewalCycle(rec, renewalCycleId);
  });
  if (row && typeof row === 'object') return row as RenewPaymentRow;
  const cycle = renewalCycleId?.trim();
  if (cycle) return pickLegacyUntaggedRenewPayment(payments);
  return null;
}

function collectRenewPaymentCandidates(
  details: VendorRenewUrnDetailsResult | null | undefined,
  quickView: RenewQuickViewData | null | undefined
): unknown[] {
  const seen = new Set<string>();
  const out: unknown[] = [];
  const push = (p: unknown) => {
    if (!p || typeof p !== 'object') return;
    const rec = p as Record<string, unknown>;
    const key = String(rec._id ?? rec.id ?? rec.paymentId ?? rec.paymentReferenceNo ?? out.length);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(p);
  };
  const qv = quickView as Record<string, unknown> | undefined;
  if (qv?.payment && typeof qv.payment === 'object') push(qv.payment);
  if (Array.isArray(quickView?.payments)) quickView.payments.forEach(push);
  const view = buildRenewUrnDetailsView(details);
  if (view?.payments) view.payments.forEach(push);
  return out;
}

/** Quick View renewal fee card — details + quick-view, scoped to active cycle. */
export function readRenewQuickViewFeeAmount(
  details: VendorRenewUrnDetailsResult | null | undefined,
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
  const n = Number(row.quoteTotal ?? row.totalAmount ?? row.quoteAmount ?? row.quotedAmount);
  return Number.isFinite(n) ? n : 0;
}

/** Cycle id for PATCH/POST — context, payment row, then quick-view/details. */
export function resolveRenewPaymentCycleId(
  renewalCycleId: string | null | undefined,
  payment: RenewPaymentRow | null | undefined,
  sources?: {
    urnDetails?: VendorRenewUrnDetailsResult | null;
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

export function pickRenewPaymentAmount(payments: unknown[] | null | undefined): number {
  const row = pickRenewPaymentFromPayments(payments);
  if (!row) return 0;
  const n = Number(row.quoteTotal ?? row.totalAmount ?? row.quoteAmount ?? row.quotedAmount);
  return Number.isFinite(n) ? n : 0;
}

export function pickRenewPayment(
  quickView: RenewQuickViewData | null | undefined,
  renewalCycleId?: string | null
): RenewPaymentRow | null {
  const single = (quickView as Record<string, unknown> | undefined)?.payment;
  if (single && typeof single === 'object') {
    const rec = single as Record<string, unknown>;
    if (isRenewPaymentRow(rec) && paymentMatchesRenewalCycle(rec, renewalCycleId)) {
      return single as RenewPaymentRow;
    }
  }
  return pickRenewPaymentFromPayments(quickView?.payments, renewalCycleId);
}

export function pickRenewPaymentFromUrnDetails(
  details: VendorRenewUrnDetailsResult | null | undefined,
  renewalCycleId?: string | null
): RenewPaymentRow | null {
  const view = buildRenewUrnDetailsView(details, renewalCycleId);
  if (!view) return null;
  const single = (details?.rawRoot as Record<string, unknown> | undefined)?.payment;
  if (single && typeof single === 'object') {
    const rec = single as Record<string, unknown>;
    if (isRenewPaymentRow(rec) && paymentMatchesRenewalCycle(rec, renewalCycleId)) {
      return single as RenewPaymentRow;
    }
  }
  return pickRenewPaymentFromPayments(view.payments, renewalCycleId);
}

/** Prefer renew details `GET /renew/details` (authoritative), then quick-view fallback. */
export function resolveRenewPayment(
  details: VendorRenewUrnDetailsResult | null | undefined,
  quickView: RenewQuickViewData | null | undefined,
  renewalCycleId?: string | null
): RenewPaymentRow | null {
  const cycle =
    resolveRenewalCycleId(renewalCycleId, { urnDetails: details, quickView }) || undefined;
  return pickRenewPaymentFromUrnDetails(details, cycle) ?? pickRenewPayment(quickView, cycle);
}

export function readVendorIdFromQuickView(quickView: RenewQuickViewData | null | undefined): string {
  return String(
    quickView?.vendorId ??
      quickView?.vendor_id ??
      (quickView?.product_details as Record<string, unknown> | undefined)?.vendorId ??
      (quickView?.product_details as Record<string, unknown> | undefined)?.vendor_id ??
      ''
  ).trim();
}

/** Renew flow: vendor submits proof when fee exists and status is generated (0) or admin-rejected (3). No proposal approval step. */
export function canVendorSubmitRenewPaymentProof(
  payment: RenewPaymentRow | null | undefined
): boolean {
  if (!payment) return false;
  const ps = Number(payment.paymentStatus ?? payment.payment_status ?? -1);
  return ps === 0 || ps === 3;
}

/** Aligns with uncertified registration fee: pending until vendor uploads proof, then submitted for admin review. */
export function getPaymentStatusLabel(status?: number): string {
  switch (Number(status)) {
    case 0:
      return 'Payment Generated';
    case 1:
      return 'Submitted';
    case 2:
      return 'Payment Approved';
    case 3:
      return 'Rejected';
    default:
      return 'Unknown';
  }
}
