/** Renewal cycle resolution — aligned with admin `lib/renew/renewCycleContext.ts`. */

import { RENEW_URN_STATUS } from '@/lib/renew/urnStatus';

export type RenewalCycleRow = Record<string, unknown>;

const OPEN_CYCLE_STATUSES = new Set([
  'in_progress',
  'in-progress',
  'open',
  'active',
  'pending',
  'started',
]);

function toRecord(value: unknown): RenewalCycleRow | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as RenewalCycleRow;
}

function readCycleId(cycle: RenewalCycleRow | null): string | null {
  if (!cycle) return null;
  const id = cycle.id ?? cycle._id ?? cycle.renewalCycleId ?? cycle.renewal_cycle_id;
  return id != null && String(id).trim() ? String(id).trim() : null;
}

function readCycleNo(cycle: RenewalCycleRow | null): number | null {
  if (!cycle) return null;
  const no = cycle.cycleNo ?? cycle.renewalCycleNo ?? cycle.renewal_cycle_no;
  return no != null && Number.isFinite(Number(no)) ? Number(no) : null;
}

function readCycleStatus(cycle: RenewalCycleRow | null): string {
  if (!cycle) return '';
  return String(cycle.status ?? cycle.cycleStatus ?? cycle.cycle_status ?? '')
    .trim()
    .toLowerCase();
}

export function isOpenRenewalCycle(cycle: RenewalCycleRow | null | undefined): boolean {
  const status = readCycleStatus(cycle ?? null);
  if (!status) return false;
  return OPEN_CYCLE_STATUSES.has(status);
}

export function readActiveRenewalCycle(
  source: Record<string, unknown> | null | undefined
): RenewalCycleRow | null {
  if (!source) return null;
  const renewCtx = toRecord(source.renewContext) ?? toRecord(source.renew_context);
  return (
    toRecord(renewCtx?.activeRenewalCycle) ??
    toRecord(renewCtx?.active_renewal_cycle) ??
    toRecord(renewCtx?.activeRenewCycle) ??
    toRecord(source.activeRenewalCycle) ??
    toRecord(source.active_renewal_cycle) ??
    toRecord(source.activeRenewCycle) ??
    toRecord(source.renewalCycle)
  );
}

function pickRenewalCycleId(source: Record<string, unknown> | null | undefined): string | null {
  if (!source) return null;

  const direct = source.renewalCycleId ?? source.renewal_cycle_id;
  if (direct != null && String(direct).trim()) return String(direct).trim();

  const renewCtx = toRecord(source.renewContext) ?? toRecord(source.renew_context);
  if (renewCtx) {
    const fromCtx = renewCtx.renewalCycleId ?? renewCtx.renewal_cycle_id;
    if (fromCtx != null && String(fromCtx).trim()) return String(fromCtx).trim();

    const active =
      toRecord(renewCtx.activeRenewalCycle) ??
      toRecord(renewCtx.active_renewal_cycle) ??
      toRecord(renewCtx.activeRenewCycle);
    if (active) {
      const id = active.id ?? active._id ?? active.renewalCycleId ?? active.renewal_cycle_id;
      if (id != null && String(id).trim()) return String(id).trim();
    }
  }

  const active =
    toRecord(source.activeRenewalCycle) ??
    toRecord(source.active_renewal_cycle) ??
    toRecord(source.activeRenewCycle) ??
    toRecord(source.renewalCycle);
  if (active) {
    const id = active.id ?? active._id ?? active.renewalCycleId ?? active.renewal_cycle_id;
    if (id != null && String(id).trim()) return String(id).trim();
  }

  return null;
}

export function requireRenewalCycleId(
  cycleId: string | null | undefined,
  action = 'continuing'
): string {
  const trimmed = cycleId?.trim();
  if (!trimmed) {
    throw new Error(`Renewal cycle is not loaded. Refresh the page before ${action}.`);
  }
  return trimmed;
}

export function pickRenewPaymentCycleFromPayments(
  payments: unknown[] | null | undefined
): string {
  if (!Array.isArray(payments)) return '';
  for (const p of payments) {
    if (!p || typeof p !== 'object') continue;
    const rec = p as Record<string, unknown>;
    const pt = String(rec.paymentType ?? rec.payment_type ?? '').toLowerCase();
    if (pt !== 'renew' && !pt.includes('renewal')) continue;
    const id = String(rec.renewalCycleId ?? rec.renewal_cycle_id ?? '').trim();
    if (id) return id;
  }
  return '';
}

export type ResolveRenewalCycleSources = {
  urnDetails?: {
    renewContext?: { renewalCycleId?: string } | null;
    rawRoot?: Record<string, unknown>;
    items?: Array<Record<string, unknown>>;
  } | null;
  quickView?: Record<string, unknown> | null;
};

export function pickActiveRenewalCycleId(
  source: Record<string, unknown> | null | undefined
): string | null {
  if (!source) return null;

  const renewCtx = toRecord(source.renewContext) ?? toRecord(source.renew_context);
  const ctxCycleId =
    renewCtx?.renewalCycleId != null ? String(renewCtx.renewalCycleId).trim() : '';
  const active = readActiveRenewalCycle(source);
  const activeId = readCycleId(active);

  if (ctxCycleId && activeId && ctxCycleId !== activeId) {
    if (isOpenRenewalCycle(active)) return activeId;
    return ctxCycleId;
  }

  if (activeId && isOpenRenewalCycle(active)) return activeId;
  if (ctxCycleId) return ctxCycleId;
  if (activeId) return activeId;

  return pickRenewalCycleId(source);
}

export function resolveRenewalCycleId(
  contextCycleId: string | null | undefined,
  sources?: ResolveRenewalCycleSources
): string {
  const fromCtx = contextCycleId?.trim();
  if (fromCtx) return fromCtx;

  const paymentCandidates: unknown[] = [];
  const qv = sources?.quickView;
  if (qv) {
    if (qv.payment && typeof qv.payment === 'object') paymentCandidates.push(qv.payment);
    if (Array.isArray(qv.payments)) paymentCandidates.push(...qv.payments);
  }
  for (const item of sources?.urnDetails?.items ?? []) {
    if (Array.isArray(item.payments)) paymentCandidates.push(...item.payments);
  }
  const fromPayment = pickRenewPaymentCycleFromPayments(paymentCandidates);
  if (fromPayment) return fromPayment;

  const merged: Record<string, unknown> = {
    ...(qv ?? {}),
    renewContext: sources?.urnDetails?.renewContext ?? qv?.renewContext ?? qv?.renew_context,
  };
  return (
    pickActiveRenewalCycleId(merged) ??
    pickActiveRenewalCycleId(sources?.urnDetails?.rawRoot ?? null) ??
    pickRenewalCycleId(merged) ??
    pickRenewalCycleId(sources?.urnDetails?.rawRoot ?? null) ??
    ''
  );
}

export function readRenewalCycleNo(
  source: Record<string, unknown> | null | undefined
): number | null {
  const renewCtx = toRecord(source?.renewContext) ?? toRecord(source?.renew_context);
  const active = readActiveRenewalCycle(source);
  const ctxCycle = toRecord(renewCtx?.activeRenewalCycle);
  return readCycleNo(active) ?? readCycleNo(ctxCycle);
}

function parseNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Workflow/badge status for renew UI.
 * When a new cycle is `in_progress` but the URN row still has `urn_status = 11` from the
 * previous completion, treat the flow as starting at payment pending (12).
 */
export function resolveRenewDisplayUrnStatus(input: {
  urnStatus?: number | null;
  renewContext?: Record<string, unknown> | null;
  quickView?: Record<string, unknown> | null;
}): number {
  const global = parseNumber(
    input.renewContext?.urnStatus ??
      input.renewContext?.urn_status ??
      input.quickView?.urnStatus ??
      input.quickView?.urn_status ??
      input.urnStatus,
    0
  );

  const active =
    readActiveRenewalCycle(input.renewContext ?? undefined) ??
    readActiveRenewalCycle(input.quickView ?? undefined);
  const cycleUrnStatus = parseNumber(active?.urnStatus ?? active?.urn_status, Number.NaN);

  if (isOpenRenewalCycle(active)) {
    if (Number.isFinite(cycleUrnStatus) && cycleUrnStatus >= RENEW_URN_STATUS.PAYMENT_PENDING) {
      return cycleUrnStatus;
    }
    if (global === RENEW_URN_STATUS.VERIFICATION_COMPLETED) {
      return RENEW_URN_STATUS.PAYMENT_PENDING;
    }
  }

  return global;
}

export type RenewCycleSnapshot = {
  renewalCycleId: string | null;
  renewalCycleNo: number | null;
  cycleStatus: string;
  urnStatus: number;
  productRenewStatus: number;
  validTill: string;
};

export function buildRenewCycleSnapshot(quickView: Record<string, unknown> | null): RenewCycleSnapshot {
  const renewCtx = toRecord(quickView?.renewContext) ?? toRecord(quickView?.renew_context);
  const details = toRecord(quickView?.product_details) ?? toRecord(quickView?.productDetails);
  const active = readActiveRenewalCycle(quickView);

  const validTill = String(
    details?.validTillDate ??
      details?.validTill ??
      details?.valid_till ??
      details?.valid_till_date ??
      details?.validityTill ??
      ''
  ).trim();

  return {
    renewalCycleId: pickActiveRenewalCycleId(quickView),
    renewalCycleNo: readRenewalCycleNo(quickView),
    cycleStatus: readCycleStatus(active),
    urnStatus: resolveRenewDisplayUrnStatus({
      urnStatus: parseNumber(quickView?.urnStatus ?? quickView?.urn_status),
      renewContext: renewCtx,
      quickView,
    }),
    productRenewStatus: parseNumber(
      renewCtx?.productRenewStatus ??
        renewCtx?.product_renew_status ??
        quickView?.productRenewStatus ??
        quickView?.product_renew_status
    ),
    validTill,
  };
}
