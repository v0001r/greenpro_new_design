'use client';

import Link from 'next/link';
import { ArrowRight, CreditCard, Receipt } from 'lucide-react';
import { StatusPill } from '@/components/portal-shell';
import type { DashboardPaymentSnapshot } from '@/lib/vendorDashboardBatch';
import { formatInr } from '@/lib/vendorDashboardBatch';
import { vendorRoute } from '@/lib/publicPath';

function settlementTone(status: string): 'success' | 'pending' | 'info' {
  if (/settled|verified/i.test(status)) return 'success';
  if (/due|partial/i.test(status)) return 'pending';
  return 'info';
}

export function DashboardPaymentSnapshotCard({
  snapshot,
  activeUrn,
}: {
  snapshot: DashboardPaymentSnapshot;
  activeUrn: string;
}) {
  return (
    <section className="flex h-full min-w-0 flex-col rounded-lg border border-border-subtle bg-surface p-4 shadow-ds-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Payment snapshot</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeUrn ? `Fees and settlement for ${activeUrn}` : 'Payment totals across all URNs'}
          </p>
        </div>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
          <Receipt className="h-4 w-4" strokeWidth={1.75} />
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <SnapshotRow label="Total payments" value={`₹${formatInr(snapshot.totalAmount)}`} />
        <SnapshotRow
          label="Registration fees"
          value={snapshot.registrationFees > 0 ? `₹${formatInr(snapshot.registrationFees)}` : '—'}
        />
        <SnapshotRow
          label="Certification fees"
          value={snapshot.certificationFees > 0 ? `₹${formatInr(snapshot.certificationFees)}` : '—'}
        />
        <SnapshotRow
          label="Verified"
          value={`₹${formatInr(snapshot.verifiedAmount)}`}
          muted={snapshot.verifiedAmount === 0}
        />
        {snapshot.dueAmount > 0 ? (
          <SnapshotRow label="Amount due" value={`₹${formatInr(snapshot.dueAmount)}`} emphasis />
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4">
        <StatusPill tone={settlementTone(snapshot.settlementStatus)}>{snapshot.settlementStatus}</StatusPill>
        <span className="text-xs text-muted-foreground">
          {snapshot.transactionCount} payment{snapshot.transactionCount === 1 ? '' : 's'}
        </span>
      </div>

      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Link
          href={vendorRoute(activeUrn ? `/payment-history?search=${encodeURIComponent(activeUrn)}` : '/payment-history')}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
        >
          View payments
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        {activeUrn ? (
          <Link
            href={vendorRoute(`/urn-details/${encodeURIComponent(activeUrn)}`)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:opacity-90"
          >
            <CreditCard className="h-3.5 w-3.5" />
            Make payment
          </Link>
        ) : null}
      </div>
    </section>
  );
}

function SnapshotRow({
  label,
  value,
  muted,
  emphasis,
}: {
  label: string;
  value: string;
  muted?: boolean;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={
          emphasis
            ? 'font-semibold tabular-nums text-amber-800'
            : muted
              ? 'tabular-nums text-muted-foreground'
              : 'font-medium tabular-nums text-foreground'
        }
      >
        {value}
      </span>
    </div>
  );
}
