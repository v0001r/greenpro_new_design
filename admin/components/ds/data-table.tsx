import type { ReactNode, TableHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { ds } from '@/lib/design-system/tokens';
import { motion } from '@/lib/motion';
import { cn } from '@/lib/cn';

export function DataTable({ className, children }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn(ds.table.card, 'flex min-w-0 max-w-full flex-col overflow-hidden', className)}>
      {children}
    </section>
  );
}

export function DataTableToolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(ds.table.toolbar, className)}>{children}</div>;
}

export function DataTableToolbarTitle({ title, description }: { title: string; description?: string }) {
  return (
    <div className="min-w-0">
      <h2 className={ds.type.sectionTitle}>{title}</h2>
      {description ? <p className={ds.type.sectionSubtitle}>{description}</p> : null}
    </div>
  );
}

export function DataTableToolbarActions({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-wrap items-center gap-2', className)}>{children}</div>;
}

export function DataTableScroll({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(ds.table.scroll, className)}>{children}</div>;
}

export function DataTableElement({
  className,
  minWidth,
  style,
  ...props
}: TableHTMLAttributes<HTMLTableElement> & { minWidth?: number }) {
  return (
    <table
      className={cn(ds.table.table, className)}
      style={minWidth ? { minWidth, ...style } : style}
      {...props}
    />
  );
}

export function DataTableHeader({
  children,
  className,
  sticky = true,
}: {
  children: ReactNode;
  className?: string;
  sticky?: boolean;
}) {
  return <thead className={cn(sticky && ds.table.headSticky, className)}>{children}</thead>;
}

export function DataTableHeaderRow({
  children,
  className,
  tinted,
}: {
  children: ReactNode;
  className?: string;
  tinted?: boolean;
}) {
  return <tr className={cn(ds.table.headerRow, tinted && ds.table.tintedHeader, className)}>{children}</tr>;
}

export function DataTableBody({ children, className }: { children: ReactNode; className?: string }) {
  return <tbody className={className}>{children}</tbody>;
}

export function DataTableRow({
  children,
  className,
  interactive,
  selected,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement> & { interactive?: boolean; selected?: boolean }) {
  return (
    <tr
      className={cn(interactive ? ds.table.rowInteractive : ds.table.row, className)}
      data-state={selected ? 'selected' : undefined}
      {...props}
    >
      {children}
    </tr>
  );
}

export function DataTableHead({
  children,
  align = 'left',
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & { align?: 'left' | 'center' | 'right' }) {
  const alignClass =
    align === 'right' ? ds.table.headRight : align === 'center' ? ds.table.headCenter : ds.table.head;
  return (
    <th scope="col" className={cn(alignClass, className)} {...props}>
      {children}
    </th>
  );
}

export function DataTableCell({
  children,
  variant = 'default',
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement> & {
  variant?: 'default' | 'muted' | 'mono' | 'right' | 'center' | 'actions';
}) {
  const variantClass = {
    default: ds.table.cell,
    muted: ds.table.cellMuted,
    mono: ds.table.cellMono,
    right: ds.table.cellRight,
    center: ds.table.cellCenter,
    actions: ds.table.cellActions,
  }[variant];
  return (
    <td className={cn(variantClass, className)} {...props}>
      {children}
    </td>
  );
}

export function DataTableEmpty({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className={ds.table.empty}>
        {children}
      </td>
    </tr>
  );
}

export function DataTableFooter({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(ds.table.footer, 'shrink-0', className)}>{children}</div>;
}

export function TableEmptyState({
  title,
  description,
  compact,
}: {
  title: string;
  description?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn('text-center', compact ? 'py-6' : 'py-10')}>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
    </div>
  );
}

export function PageCard({
  title,
  description,
  children,
  className,
  padding = true,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  padding?: boolean;
}) {
  return (
    <section className={cn(motion.card, padding && 'p-5', className)}>
      {title ? (
        <header className="mb-4">
          <h2 className={ds.type.sectionTitle}>{title}</h2>
          {description ? <p className={ds.type.sectionSubtitle}>{description}</p> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
