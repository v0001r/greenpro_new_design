import type { LucideIcon } from 'lucide-react';
import { Award, ClipboardList, CreditCard, Package } from 'lucide-react';
import type { DashboardPaymentSnapshot, StatusBreakdown, UrnBatchSummary } from '@/lib/vendorDashboardBatch';
import { formatInr } from '@/lib/vendorDashboardBatch';
import { cn } from '@/lib/cn';

type KpiCard = {
  icon: LucideIcon;
  label: string;
  value: string;
  hint: string;
  iconClass: string;
  surfaceClass: string;
};

export function DashboardKpiStrip({
  activeUrn,
  breakdown,
  urnSummary,
  paymentSnapshot,
  urnBatchCount,
}: {
  activeUrn: string;
  breakdown: StatusBreakdown;
  urnSummary: UrnBatchSummary | null;
  paymentSnapshot: DashboardPaymentSnapshot;
  urnBatchCount: number;
}) {
  const cards: KpiCard[] =
    activeUrn && urnSummary
      ? [
          {
            icon: Package,
            label: 'Products',
            value: String(urnSummary.productCount),
            hint: `${urnSummary.activeCount} active · ${urnSummary.inactiveCount} inactive`,
            iconClass: 'border-primary/20 bg-primary-soft text-primary',
            surfaceClass: 'border-primary/15 bg-primary-soft/40',
          },
          {
            icon: Award,
            label: 'Certified',
            value: String(urnSummary.certifiedCount),
            hint: `${urnSummary.inReviewCount} in review`,
            iconClass: 'border-emerald-200/80 bg-emerald-50 text-emerald-800',
            surfaceClass: 'border-emerald-200/50 bg-emerald-50/50',
          },
          {
            icon: ClipboardList,
            label: 'Pending',
            value: String(urnSummary.pendingCount),
            hint: 'Awaiting certification',
            iconClass: 'border-amber-200/80 bg-amber-50 text-amber-800',
            surfaceClass: 'border-amber-200/50 bg-amber-50/50',
          },
          {
            icon: CreditCard,
            label: 'Payments',
            value: paymentSnapshot.settlementStatus,
            hint:
              paymentSnapshot.dueAmount > 0
                ? `₹${formatInr(paymentSnapshot.dueAmount)} due`
                : `${paymentSnapshot.transactionCount} payment${paymentSnapshot.transactionCount === 1 ? '' : 's'}`,
            iconClass: 'border-sky-200/80 bg-sky-50 text-sky-800',
            surfaceClass: 'border-sky-200/50 bg-sky-50/50',
          },
        ]
      : [
          {
            icon: Package,
            label: 'URN batches',
            value: String(urnBatchCount),
            hint: 'Across your account',
            iconClass: 'border-primary/20 bg-primary-soft text-primary',
            surfaceClass: 'border-primary/15 bg-primary-soft/40',
          },
          {
            icon: ClipboardList,
            label: 'Products',
            value: String(breakdown.total),
            hint: `${breakdown.pending} pending`,
            iconClass: 'border-amber-200/80 bg-amber-50 text-amber-800',
            surfaceClass: 'border-amber-200/50 bg-amber-50/50',
          },
          {
            icon: Award,
            label: 'Certified',
            value: String(breakdown.certified),
            hint: `${breakdown.inReview} in review`,
            iconClass: 'border-emerald-200/80 bg-emerald-50 text-emerald-800',
            surfaceClass: 'border-emerald-200/50 bg-emerald-50/50',
          },
          {
            icon: CreditCard,
            label: 'Payments',
            value: paymentSnapshot.settlementStatus,
            hint:
              paymentSnapshot.dueAmount > 0
                ? `₹${formatInr(paymentSnapshot.dueAmount)} due`
                : `${paymentSnapshot.transactionCount} records`,
            iconClass: 'border-sky-200/80 bg-sky-50 text-sky-800',
            surfaceClass: 'border-sky-200/50 bg-sky-50/50',
          },
        ];

  return (
    <section aria-label="Dashboard summary">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {cards.map((card) => (
          <article
            key={card.label}
            className={cn(
              'min-w-0 rounded-lg border p-3 shadow-ds-xs transition-shadow hover:shadow-ds-soft',
              card.surfaceClass
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-md border', card.iconClass)}>
                <card.icon className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <span className="truncate text-[11px] font-medium text-muted-foreground">{card.hint}</span>
            </div>
            <p className="mt-2 truncate text-lg font-semibold leading-none text-foreground sm:text-xl">
              {card.value}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{card.label}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
