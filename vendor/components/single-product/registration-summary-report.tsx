import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';

type SummaryPlant = {
  id: string | number;
  plantName: string;
  plantLocation: string;
  countryName: string;
  stateName: string;
  city: string;
};

function SummaryCard({
  title,
  badge,
  children,
  className,
}: {
  title: string;
  badge?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(motion.regPanel, 'flex flex-col', className)}>
      <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
        <h2 className={motion.regSectionTitle}>{title}</h2>
        {badge ? (
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
            {badge}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function SummaryField({
  label,
  value,
  multiline,
}: {
  label: string;
  value?: string;
  multiline?: boolean;
}) {
  const isEmpty = !value?.trim();

  return (
    <div className="space-y-1">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'text-base font-semibold text-foreground',
          multiline && 'leading-relaxed',
          isEmpty && 'font-normal text-muted-foreground'
        )}
      >
        <span className={cn(multiline && 'whitespace-pre-wrap break-words')}>
          {value?.trim() || '—'}
        </span>
      </dd>
    </div>
  );
}

export function RegistrationSummaryReport({
  productName,
  categoryLabel,
  productDetails,
  plants,
}: {
  productName: string;
  categoryLabel: string;
  productDetails: string;
  plants: SummaryPlant[];
}) {
  return (
    <div
      className="grid gap-5 lg:grid-cols-[3fr_7fr] lg:items-start lg:gap-6"
      aria-label="Registration summary"
    >
      <SummaryCard title="Product Details" className="lg:sticky lg:top-24">
        <dl className="space-y-4">
          <SummaryField label="Product name" value={productName} />
          <SummaryField label="Category" value={categoryLabel} />
          <SummaryField label="Product description" value={productDetails} multiline />
        </dl>
      </SummaryCard>

      <SummaryCard
        title="Manufacturing Units"
        badge={`${plants.length} ${plants.length === 1 ? 'unit' : 'units'}`}
        className="min-h-0 lg:max-h-[min(420px,calc(100vh-18rem))]"
      >
        <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-border-subtle/80">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr className="border-b border-border-subtle text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground shadow-[0_1px_0_var(--color-border-subtle)]">
                <th className="px-3 py-2.5 font-semibold">#</th>
                <th className="px-3 py-2.5 font-semibold">Plant name</th>
                <th className="px-3 py-2.5 font-semibold">Address</th>
                <th className="px-3 py-2.5 font-semibold">Country</th>
                <th className="px-3 py-2.5 font-semibold">State</th>
                <th className="px-3 py-2.5 font-semibold">City</th>
              </tr>
            </thead>
            <tbody>
              {plants.map((plant, idx) => (
                <tr
                  key={plant.id}
                  className={cn(
                    'border-b border-border-subtle last:border-b-0',
                    idx % 2 === 1 && 'bg-surface-muted/40'
                  )}
                >
                  <td className="px-3 py-3 align-top tabular-nums text-muted-foreground">
                    {idx + 1}
                  </td>
                  <td className="px-3 py-3 align-top font-medium text-foreground">
                    {plant.plantName || '—'}
                  </td>
                  <td className="max-w-[200px] break-words px-3 py-3 align-top text-foreground">
                    {plant.plantLocation || '—'}
                  </td>
                  <td className="px-3 py-3 align-top text-foreground">{plant.countryName || '—'}</td>
                  <td className="px-3 py-3 align-top text-foreground">{plant.stateName || '—'}</td>
                  <td className="px-3 py-3 align-top text-foreground">{plant.city || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SummaryCard>
    </div>
  );
}
