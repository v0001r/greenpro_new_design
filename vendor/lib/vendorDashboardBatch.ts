import type { ApplicationRow, OverallVariant } from '@/lib/vendorDashboardApplications';
import type { ProgressStepRow, ProgressTracking } from '@/lib/vendorDashboardProgress';
import { formatProgressResponsibility } from '@/lib/vendorDashboardProgress';
import type { Payment } from '@/services/payment.service';
import type { VendorDashboardOverview } from '@/lib/vendorDashboardOverviewApi';

export type StatusBreakdown = {
  total: number;
  pending: number;
  certified: number;
  rejected: number;
  inReview: number;
};

export type DashboardPaymentSnapshot = {
  totalAmount: number;
  registrationFees: number;
  certificationFees: number;
  verifiedAmount: number;
  dueAmount: number;
  settlementStatus: string;
  productCount: number;
  transactionCount: number;
};

export type JourneyStep = {
  label: string;
  role: string;
  state: 'done' | 'active' | 'todo';
};

export function computeStatusBreakdown(rows: ApplicationRow[]): StatusBreakdown {
  let pending = 0;
  let certified = 0;
  let rejected = 0;
  let inReview = 0;

  for (const row of rows) {
    if (row.overall_variant === 'certified') certified++;
    else if (row.overall_variant === 'rejected') rejected++;
    else if (/review/i.test(row.overall)) inReview++;
    else pending++;
  }

  return { total: rows.length, pending, certified, rejected, inReview };
}

export function computeBreakdownFromOverview(overview: VendorDashboardOverview): StatusBreakdown {
  const statusItems = overview.productStatus?.items ?? [];
  const certified = statusItems.find((i) => /certif/i.test(i.label))?.count ?? 0;
  const pending = statusItems.find((i) => /pending/i.test(i.label))?.count ?? 0;
  const inReview = statusItems.find((i) => /review/i.test(i.label))?.count ?? 0;
  const rejected = statusItems.find((i) => /reject/i.test(i.label))?.count ?? 0;
  const total = overview.kpiCards.find((c) => c.key === 'totalProducts')?.value ?? certified + pending + inReview + rejected;
  return { total, pending, certified, rejected, inReview };
}

export function computePaymentSnapshot(payments: Payment[]): DashboardPaymentSnapshot {
  let totalAmount = 0;
  let registrationFees = 0;
  let certificationFees = 0;
  let verifiedAmount = 0;
  let dueAmount = 0;
  const urns = new Set<string>();

  for (const p of payments) {
    const amount = Number(p.quoteTotal ?? p.quoteAmount ?? 0);
    totalAmount += amount;
    if (p.urnNo) urns.add(p.urnNo);
    const type = String(p.paymentType ?? '').toLowerCase();
    if (type.includes('registration')) registrationFees += amount;
    if (type.includes('certification')) certificationFees += amount;
    if (p.paymentStatus === 2) verifiedAmount += amount;
    else if (p.paymentStatus === 0 || p.paymentStatus === 1) dueAmount += amount;
  }

  let settlementStatus = 'Settled';
  if (dueAmount > 0 && verifiedAmount > 0) settlementStatus = 'Partial';
  else if (dueAmount > 0) settlementStatus = 'Due';

  return {
    totalAmount,
    registrationFees,
    certificationFees,
    verifiedAmount,
    dueAmount,
    settlementStatus,
    productCount: urns.size,
    transactionCount: payments.length,
  };
}

export function mapProgressToJourneySteps(progress: ProgressTracking | null): JourneyStep[] {
  if (!progress?.progressSteps?.length) return [];
  return progress.progressSteps.map((step: ProgressStepRow) => ({
    label: step.label,
    role: formatProgressResponsibility(step.responsibility) || '—',
    state:
      step.status === 'completed' ? 'done' : step.status === 'active' ? 'active' : 'todo',
  }));
}

export function computeJourneyActiveStep(steps: JourneyStep[]): number {
  const idx = steps.findIndex((s) => s.state === 'active');
  if (idx >= 0) return idx + 1;
  if (steps.length > 0 && steps.every((s) => s.state === 'done')) return steps.length;
  return 1;
}

export function computeJourneyProgressPercent(steps: JourneyStep[], apiPercent?: number): number {
  if (apiPercent != null && Number.isFinite(apiPercent)) return Math.min(100, Math.max(0, Math.round(apiPercent)));
  if (!steps.length) return 0;
  const done = steps.filter((s) => s.state === 'done').length;
  return Math.round((done / steps.length) * 100);
}

export function collectUrnOptions(
  overview: VendorDashboardOverview,
  progress: ProgressTracking | null,
  applicationUrns: string[]
): string[] {
  const set = new Set<string>();
  for (const row of overview.recentEois?.items ?? []) {
    if (row.urn) set.add(row.urn);
  }
  if (progress?.urnNo) set.add(progress.urnNo);
  for (const u of applicationUrns) {
    if (u) set.add(u);
  }
  return Array.from(set).sort();
}

export function urnStatusFromRows(
  activeUrn: string,
  rows: ApplicationRow[]
): { label: string; tone: 'pending' | 'info' | 'success' } {
  if (!activeUrn) return { label: 'All batches', tone: 'info' };
  if (rows.length === 0) return { label: 'No data', tone: 'pending' };
  if (rows.every((r) => r.overall_variant === 'certified'))
    return { label: 'Certified', tone: 'success' };
  if (rows.some((r) => /review/i.test(r.overall))) return { label: 'In review', tone: 'info' };
  return { label: 'Pending', tone: 'pending' };
}

export function overallToPillTone(
  variant: OverallVariant
): 'pending' | 'success' | 'destructive' | 'info' {
  if (variant === 'certified') return 'success';
  if (variant === 'rejected') return 'destructive';
  return 'pending';
}

export function formatInr(value: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value);
}

export function exportApplicationsCsv(rows: ApplicationRow[]) {
  const headers = ['URN', 'EOI', 'Product', 'Approval', 'Site Visit', 'Certification', 'Overall'];
  const escape = (v: string) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [r.urn_no ?? '', r.eoi_no, r.product_name, r.product_approval, r.site_visit ?? '', r.certification, r.overall]
        .map(escape)
        .join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `applications-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export type UrnBatchSummary = {
  productCount: number;
  activeCount: number;
  inactiveCount: number;
  certifiedCount: number;
  inReviewCount: number;
  pendingCount: number;
};

export function computeUrnBatchSummary(rows: ApplicationRow[]): UrnBatchSummary {
  let certifiedCount = 0;
  let inReviewCount = 0;
  let pendingCount = 0;
  for (const r of rows) {
    if (r.overall_variant === 'certified') certifiedCount++;
    else if (/review/i.test(r.overall)) inReviewCount++;
    else pendingCount++;
  }
  return {
    productCount: rows.length,
    activeCount: rows.filter((r) => r.product_status === 1).length,
    inactiveCount: rows.filter((r) => r.product_status !== 1).length,
    certifiedCount,
    inReviewCount,
    pendingCount,
  };
}
