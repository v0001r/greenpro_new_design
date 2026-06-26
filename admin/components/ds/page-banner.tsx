import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { BannerDecorations, BannerStatDiagonalAccent } from '@/components/ds/banner-decorations';
import { PortalBreadcrumbs } from '@/components/ds/portal-breadcrumbs';
import { cn } from '@/lib/cn';

export type PageBannerStat = {
  id: string;
  label: string;
  value: string;
  icon: LucideIcon;
  active?: boolean;
  accent?: boolean;
  onClick?: () => void;
};

export function resolveBannerStatAccent(
  stat: PageBannerStat,
  index: number,
  total: number
): boolean {
  if (stat.accent !== undefined) return stat.accent;
  return total >= 4 && (index === 0 || index === total - 1);
}

export function PageBanner({
  title,
  subtitle,
  breadcrumb,
  eyebrow,
  stats = [],
  aside,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  breadcrumb?: string[];
  eyebrow?: string;
  stats?: PageBannerStat[];
  aside?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const hasStats = stats.length > 0;
  const hasRight = hasStats || Boolean(aside);

  return (
    <section
      className={cn(
        'relative mb-3 overflow-x-hidden rounded-lg bg-gradient-to-br from-[#174f3a] via-[#1a5c42] to-[#123d2d] p-3 text-white shadow-[0_4px_18px_oklch(0.32_0.08_152/24%)] sm:p-3.5',
        className
      )}
    >
      <BannerDecorations />

      <div
        className={cn(
          'relative grid min-w-0 gap-3',
          hasRight &&
            'lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]'
        )}
      >
        <div className="flex min-w-0 flex-col justify-center">
          {breadcrumb && breadcrumb.length > 0 ? (
            <PortalBreadcrumbs items={breadcrumb} variant="light" className="mb-1.5" />
          ) : null}

          {eyebrow ? (
            <span className="mb-1.5 inline-flex w-fit rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-white/90">
              {eyebrow}
            </span>
          ) : null}

          <h1 className="text-xl font-bold tracking-tight sm:text-[1.5rem]">{title}</h1>

          {subtitle ? (
            <p className="mt-1.5 max-w-xl text-sm leading-snug text-white/80">{subtitle}</p>
          ) : null}

          {actions ? <div className="mt-3 flex flex-wrap gap-2">{actions}</div> : null}
        </div>

        {aside ? <div className="min-w-0">{aside}</div> : null}

        {!aside && hasStats ? (
          <div
            className={cn(
              'grid w-full min-w-0 gap-2',
              stats.length === 1 && 'grid-cols-1',
              stats.length >= 2 && 'grid-cols-2'
            )}
          >
            {stats.map((stat, index) => (
              <PageBannerStatTile
                key={stat.id}
                {...stat}
                accent={resolveBannerStatAccent(stat, index, stats.length)}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function statValueSizeClass(value: string): string {
  const len = value.length;
  if (len > 12) return 'text-[0.625rem]';
  if (len > 9) return 'text-[0.6875rem]';
  if (len > 6) return 'text-xs';
  return 'text-sm';
}

export function PageBannerStatTile({
  icon: Icon,
  label,
  value,
  active,
  accent = false,
  onClick,
}: PageBannerStat) {
  const isAccent = accent && !active;

  const className = cn(
    'relative flex min-w-0 flex-col overflow-hidden rounded-md border px-2 py-2 text-left transition-all duration-150',
    active
      ? 'border-white/35 bg-white text-[#123d2d] shadow-[0_2px_12px_oklch(0_0_0/12%)]'
      : isAccent
        ? 'border-[#b8922a] bg-[#d4a843] text-[#1a1408] shadow-[0_2px_8px_oklch(0.35_0.06_85/22%)] hover:border-[#a68424] hover:bg-[#c9972e]'
        : 'border-white/15 bg-white/10 text-white backdrop-blur-[2px] hover:border-white/25 hover:bg-white/14'
  );

  const content = (
    <div className="relative z-[1] flex min-w-0 w-full flex-col gap-1">
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          className={cn(
            'grid h-7 w-7 shrink-0 place-items-center rounded border',
            active
              ? 'border-[#1a5c42]/20 bg-[#1a5c42]/8 text-[#1a5c42]'
              : isAccent
                ? 'border-[#a68424]/70 bg-[#c9972e] text-[#1a1408]'
                : 'border-white/20 bg-white/10 text-white'
          )}
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={2} />
        </span>
        <span
          className={cn(
            'min-w-0 flex-1 text-[11px] font-semibold leading-snug sm:text-xs',
            active ? 'text-[#1a5c42]/80' : isAccent ? 'text-[#1a1408]/75' : 'text-white/75'
          )}
        >
          {label}
        </span>
      </div>
      <span
        className={cn(
          'min-w-0 max-w-full font-bold tabular-nums leading-tight tracking-tight',
          statValueSizeClass(value),
          active ? 'text-[#123d2d]' : isAccent ? 'text-[#1a1408]' : 'text-white'
        )}
      >
        {value}
      </span>
    </div>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(className, 'w-full cursor-pointer')}>
        {isAccent ? <BannerStatDiagonalAccent /> : null}
        {content}
      </button>
    );
  }

  return (
    <article className={className}>
      {isAccent ? <BannerStatDiagonalAccent /> : null}
      {content}
    </article>
  );
}
