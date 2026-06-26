/** GreenPro design system — balanced enterprise SaaS tokens. */
export const ds = {
  pageShell: 'flex min-w-0 w-full max-w-full flex-col gap-4',
  pageGap: 'space-y-4 min-w-0 max-w-full w-full',
  sectionGap: 'mb-4',
  stackSm: 'space-y-2',
  stackMd: 'space-y-3',
  stackLg: 'space-y-5',

  type: {
    pageTitle: 'text-2xl font-bold tracking-tight text-foreground sm:text-[1.65rem]',
    sectionTitle: 'text-base font-semibold text-foreground',
    sectionSubtitle: 'mt-1 text-[0.9375rem] text-muted-foreground',
    label: 'text-xs font-semibold uppercase tracking-wide text-muted-foreground',
    body: 'text-[0.9375rem] text-foreground leading-relaxed',
    bodyMuted: 'text-[0.9375rem] text-muted-foreground leading-relaxed',
    caption: 'text-sm text-muted-foreground',
    micro: 'text-xs text-muted-foreground',
  },

  table: {
    card: 'min-w-0 max-w-full rounded-lg border border-border-subtle bg-surface shadow-ds-card',
    scroll: 'min-w-0 w-full max-w-full overflow-x-auto',
    table: 'w-full text-[0.9375rem]',
    headerRow: 'ds-table-head',
    headSticky: 'sticky top-0 z-10',
    tintedHeader: 'bg-surface-muted/50',
    head: 'ds-table-th',
    headRight: 'ds-table-th text-right',
    headCenter: 'ds-table-th text-center',
    row: 'table-row-soft border-b border-border-subtle last:border-b-0 group',
    rowInteractive:
      'table-row-soft border-b border-border-subtle last:border-b-0 cursor-pointer group',
    cell: 'ds-table-td text-foreground',
    cellMuted: 'ds-table-td text-muted-foreground',
    cellMono: 'ds-table-td font-mono text-sm text-foreground',
    cellRight: 'ds-table-td text-right tabular-nums',
    cellCenter: 'ds-table-td text-center',
    cellActions: 'ds-table-td text-right whitespace-nowrap',
    empty: 'ds-table-td py-8 text-center text-sm text-muted-foreground',
    footer: 'flex shrink-0 items-center border-t border-border-subtle bg-surface px-4 py-3',
    toolbar:
      'flex flex-col gap-2.5 border-b border-border-subtle px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4',
  },

  stat: {
    grid: 'grid min-w-0 max-w-full gap-2',
    card: 'flex min-w-0 items-center gap-2.5 rounded-md border border-border-subtle bg-surface px-3 py-2.5 shadow-ds-xs transition-all duration-150 hover:shadow-ds-soft',
    icon: 'grid h-8 w-8 shrink-0 place-items-center rounded-md border border-border-subtle bg-surface',
    value: 'truncate text-sm font-semibold tabular-nums tracking-tight text-foreground leading-tight sm:text-base',
    sub: 'text-[11px] text-muted-foreground leading-tight',
  },

  toolbar: 'mb-4 flex flex-wrap items-center gap-2',
  filterBadge:
    'grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground',
} as const;
