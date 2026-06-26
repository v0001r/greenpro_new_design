import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { portalIos } from "@/lib/portal-ui-classes";

export const portalTableHeadRowClass = "border-b border-black/[0.06]";

export const portalTableThClass =
  "px-4 py-2.5 text-left text-[13px] font-semibold text-[#1C1C1E] whitespace-nowrap";

export const portalTableCellClass =
  "px-4 py-3 align-middle text-[14px] leading-snug text-[#1C1C1E]";

export const portalTableCellTextClass = "text-[#1C1C1E]";
export const portalTableCellMutedClass = "text-[#8E8E93]";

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
}: {
  children: React.ReactNode;
  className?: string;
  align?: "left" | "center" | "right";
}) {
  return (
    <th
      className={cn(
        portalTableThClass,
        align === "center" && "text-center",
        align === "right" && "text-right",
        className
      )}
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

interface PortalTableRowProps {
  children: React.ReactNode;
  className?: string;
}

export function PortalTableRow({ children, className }: PortalTableRowProps) {
  return (
    <tr
      className={cn(
        "portal-table-row group isolate border-b border-black/[0.04] last:border-0",
        className
      )}
    >
      {children}
    </tr>
  );
}

export function PortalTableIndexCell({ index }: { index: number }) {
  return (
    <PortalTableCell className="w-12 text-[13px] font-semibold tabular-nums text-[#1C1C1E]">
      {String(index + 1).padStart(2, "0")}
    </PortalTableCell>
  );
}

interface PortalTableFooterProps {
  summary: string;
  page?: number;
  className?: string;
}

export function PortalTableFooter({ summary, page = 1, className }: PortalTableFooterProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-black/[0.06] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <p className={portalIos.footnote}>{summary}</p>
      <div className="flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full text-[#8E8E93] hover:bg-black/[0.04] hover:text-[#1C1C1E]"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          className="h-8 w-8 rounded-full bg-[#15803D] text-[13px] font-semibold text-white shadow-none hover:bg-[#166534]"
        >
          {page}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-full text-[#8E8E93] hover:bg-black/[0.04] hover:text-[#1C1C1E]"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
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
