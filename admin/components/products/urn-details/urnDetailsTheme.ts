/** Shared Tailwind class groups for vendor URN process details UI (design-system aligned). */
export const urnDetailsTheme = {
  pageShell:
    'urn-page-shell -mx-3 -mt-3 mb-0 flex min-h-0 min-w-0 w-[calc(100%+1.5rem)] max-w-none flex-1 flex-col gap-3 overflow-hidden bg-background p-3 pb-6 sm:-mx-6 sm:-mt-6 sm:w-[calc(100%+3rem)] sm:p-4',
  pageBackButton:
    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-surface p-0 text-foreground transition-colors hover:bg-surface-muted',
  pageTitle: 'text-lg font-bold tracking-tight text-foreground sm:text-xl',
  pageSubtitle: 'text-sm font-normal leading-relaxed text-muted-foreground',
  sectionLabel: 'text-[10px] font-semibold uppercase tracking-widest text-muted-foreground',
  tabTitle: 'text-sm font-semibold leading-snug text-foreground',
  tabDescription: 'mt-0.5 text-xs text-muted-foreground',
  accordionShell: 'mb-5 overflow-hidden rounded-lg border border-border-subtle',
  accordionBody:
    'border-t border-border-subtle px-4 py-4 space-y-5 text-sm leading-relaxed text-muted-foreground',
  sectionHeaderShell:
    'flex w-full items-center justify-between gap-3 bg-primary-soft/30 px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-primary-soft/45',
  unitAccordionHeader:
    'flex w-full items-center justify-between rounded-md bg-active px-3 py-2 text-left text-sm font-medium text-active-foreground shadow-sm transition-colors duration-200 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60',
  processSectionCard:
    'overflow-hidden rounded-lg border border-border-subtle bg-surface shadow-[var(--shadow-xs)]',
  reviewBarShell: 'sticky top-0 z-20 mb-4',
  accordionHeaderButton:
    'flex w-full items-center justify-between gap-3 bg-transparent px-4 py-3 text-left transition-colors hover:bg-surface-muted/50',
  sectionHeaderIcon:
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary',
  sectionHeaderTitle: 'text-left text-sm font-semibold text-foreground',
  sidebarTab: 'text-sm font-medium leading-snug',
  sidebarAside: 'hidden w-full shrink-0 lg:block lg:w-[232px] lg:self-start',
  sidebarInnerScroll: 'max-h-[calc(100dvh-12rem)] overflow-y-auto overscroll-y-contain',
  statLabel: 'text-xs font-medium text-muted-foreground',
  statValue: 'text-base font-semibold tabular-nums leading-tight text-foreground',
  statSub: 'truncate text-[11px] font-normal text-muted-foreground',
  sectionTitle: 'text-base font-semibold tracking-tight text-foreground',
  sectionLead: 'text-sm font-normal leading-relaxed text-muted-foreground',
  blockTitle: 'text-base font-semibold tracking-tight text-foreground',
  blockLead: 'text-sm font-normal leading-relaxed text-muted-foreground',
  subheading: 'text-sm font-semibold leading-snug text-foreground',
  body: 'text-sm font-normal leading-relaxed text-muted-foreground',
  bodyMuted: 'text-sm font-normal leading-relaxed text-muted-foreground/80',
  formLabel: 'text-xs font-semibold uppercase tracking-wide text-muted-foreground',
  formInput:
    'text-sm font-normal leading-normal text-foreground placeholder:font-normal placeholder:text-muted-foreground',
  cardTitle: 'text-sm font-semibold text-foreground',
  panel: 'rounded-lg border border-border-subtle bg-surface shadow-[var(--shadow-card)]',
  card: 'rounded-lg border border-border-subtle bg-surface shadow-[var(--shadow-xs)]',
  contentCard: 'rounded-lg border border-border-subtle bg-surface p-4 shadow-[var(--shadow-xs)] sm:p-5',
  summaryCard:
    'rounded-lg border border-border-subtle bg-surface p-4 shadow-[var(--shadow-xs)] transition-shadow hover:shadow-[var(--shadow-card)]',
  tableWrap: 'overflow-hidden rounded-lg border border-border-subtle',
  tableHeadCell:
    'p-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground urn-table-head',
  tableRow: 'border-t border-border-subtle hover:bg-surface-muted/50',
  kvRow: 'flex items-center justify-between border-b border-border-subtle py-2.5 last:border-0',
  kvLabel: 'text-sm font-normal text-muted-foreground',
  kvValue: 'max-w-[60%] break-words text-right text-sm font-medium text-foreground',
  contentSection:
    'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface shadow-[var(--shadow-card)]',
  calcSummaryShell:
    'space-y-4 rounded-lg border border-border-subtle bg-surface-muted/50 p-4 shadow-[var(--shadow-xs)] sm:p-5',
  calcSummaryItem: 'space-y-1',
  calcSummaryLabel: 'text-sm font-medium leading-snug text-foreground',
  calcSummaryValue: 'text-base font-semibold tabular-nums leading-tight text-foreground',
  calcSummaryFormula: 'text-xs font-normal leading-relaxed text-muted-foreground',
} as const;

export type UrnTabReviewVisual = 'approved' | 'pending' | 'rejected' | 'neutral';

export const urnTabReviewStyles: Record<
  UrnTabReviewVisual,
  { dot: string; badge: string; label: string }
> = {
  approved: {
    dot: 'bg-success',
    badge: 'bg-success-soft text-success',
    label: 'Approved',
  },
  pending: {
    dot: 'bg-warning',
    badge: 'bg-warning-soft text-warning-foreground',
    label: 'Pending',
  },
  rejected: {
    dot: 'bg-destructive',
    badge: 'bg-destructive/10 text-destructive',
    label: 'Rejected',
  },
  neutral: {
    dot: 'bg-muted-foreground/30',
    badge: 'bg-muted text-muted-foreground',
    label: 'In progress',
  },
};
