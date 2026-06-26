import { cn } from "@/lib/cn";

export const portalTableHeadRowClass = "border-b border-black/[0.06]";

export const portalTableThClass =
  "px-4 py-2.5 text-left text-[13px] font-semibold text-[#1C1C1E] whitespace-nowrap dark:text-gray-100";

export const portalTableCellClass =
  "px-4 py-3 align-top text-[14px] leading-snug text-[#1C1C1E] dark:text-gray-100";

/** Use on name / title columns so long values wrap instead of truncating. */
export const portalTableNameTextClass =
  "block min-w-0 whitespace-normal break-words [overflow-wrap:anywhere]";

export const portalTableCellTextClass = "text-[#1C1C1E] dark:text-gray-100";
export const portalTableCellMutedClass = "text-[#8E8E93] dark:text-gray-400";

export function PortalTableHead({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <thead className={className}>
      <tr className={portalTableHeadRowClass}>{children}</tr>
    </thead>
  );
}

export function PortalTableTh({
  children,
  className,
  align = "left",
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  align?: "left" | "center" | "right";
  onClick?: () => void;
}) {
  return (
    <th
      className={cn(
        portalTableThClass,
        align === "center" && "text-center",
        align === "right" && "text-right",
        onClick && "cursor-pointer select-none",
        className
      )}
      onClick={onClick}
    >
      {children}
    </th>
  );
}

export function PortalTableCell({
  children,
  className,
  align,
}: {
  children: React.ReactNode;
  className?: string;
  align?: "left" | "center" | "right";
}) {
  return (
    <td
      className={cn(
        portalTableCellClass,
        align === "center" && "text-center",
        align === "right" && "text-right",
        className
      )}
    >
      {children}
    </td>
  );
}

export function PortalTableRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <tr
      className={cn(
        "portal-table-row group isolate border-b border-black/[0.04] last:border-0 dark:border-gray-800",
        className
      )}
    >
      {children}
    </tr>
  );
}

export function PortalTableIndexCell({ index }: { index: number }) {
  return (
    <PortalTableCell className="w-12 text-[13px] font-semibold tabular-nums text-[#1C1C1E] dark:text-gray-100">
      {String(index + 1).padStart(2, "0")}
    </PortalTableCell>
  );
}

interface PortalTableFooterProps {
  summary: string;
  page?: number;
  className?: string;
  children?: React.ReactNode;
}

export function PortalTableFooter({ summary, className, children }: PortalTableFooterProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-black/[0.06] px-5 py-3.5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <p className="text-[13px] text-[#8E8E93] dark:text-gray-400">{summary}</p>
      {children}
    </div>
  );
}

export function PortalTableWrap({
  children,
  minWidth,
  className,
}: {
  children: React.ReactNode;
  minWidth?: string;
  className?: string;
}) {
  return (
    <div className={cn("overflow-x-auto px-4 pb-4 pt-1", className)}>
      <table
        className="portal-table w-full border-collapse"
        style={minWidth ? { minWidth } : undefined}
      >
        {children}
      </table>
    </div>
  );
}

export function PortalTableCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.04] dark:bg-gray-900 dark:ring-gray-800",
        className
      )}
    >
      {children}
    </div>
  );
}
