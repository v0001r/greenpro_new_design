import { Eye, Pencil, Trash2 } from "lucide-react";
import { TableIconButton } from "@/components/ui/TableIconButton";
import { PortalTableCell } from "@/components/portal/portal-table";
import { cn } from "@/lib/cn";
import {
  tableIconDeleteClassName,
  tableIconEditClassName,
  tableIconViewClassName,
} from "@/lib/tableIconButtonStyles";

type PortalRowActionsProps = {
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showView?: boolean;
  showEdit?: boolean;
  showDelete?: boolean;
  disabled?: boolean;
};

export function PortalRowActions({
  onView,
  onEdit,
  onDelete,
  showView = true,
  showEdit = true,
  showDelete = true,
  disabled = false,
}: PortalRowActionsProps) {
  return (
    <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
      {showView ? (
        <TableIconButton
          icon={Eye}
          label="View"
          disabled={disabled}
          className={tableIconViewClassName}
          onClick={onView}
        />
      ) : null}
      {showEdit ? (
        <TableIconButton
          icon={Pencil}
          label="Edit"
          disabled={disabled}
          className={tableIconEditClassName}
          onClick={onEdit}
        />
      ) : null}
      {showDelete ? (
        <TableIconButton
          icon={Trash2}
          label="Delete"
          disabled={disabled}
          className={tableIconDeleteClassName}
          onClick={onDelete}
        />
      ) : null}
    </div>
  );
}

export function PortalActionCell({
  children,
  className,
  onClick,
  rowSpan,
  colSpan,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLTableCellElement>;
  rowSpan?: number;
  colSpan?: number;
}) {
  return (
    <PortalTableCell
      align="center"
      className={cn("w-[1%] min-w-[4.75rem] max-w-[8rem] whitespace-normal", className)}
      onClick={onClick}
      rowSpan={rowSpan}
      colSpan={colSpan}
    >
      <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5">
        {children}
      </div>
    </PortalTableCell>
  );
}

export function PortalStatusCell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <PortalTableCell align="center" className={cn("w-[1%] whitespace-nowrap", className)}>
      {children}
    </PortalTableCell>
  );
}
