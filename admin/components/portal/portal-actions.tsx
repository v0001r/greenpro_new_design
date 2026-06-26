import { Eye, Pencil, Trash2 } from "lucide-react";
import { TableIconButton } from "@/components/admin/TableIconButton";
import { PortalTableCell } from "@/components/portal/portal-table";
import { cn } from "@/lib/cn";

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
    <div className="flex items-center justify-center gap-1">
      {showView ? (
        <TableIconButton
          icon={Eye}
          label="View"
          disabled={disabled}
          className="bg-[#E5E5EA]/80 text-[#007AFF] hover:bg-[#D1D1D6] dark:bg-gray-800 dark:text-blue-400 dark:hover:bg-gray-700"
          onClick={onView}
        />
      ) : null}
      {showEdit ? (
        <TableIconButton
          icon={Pencil}
          label="Edit"
          disabled={disabled}
          className="bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7] dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
          onClick={onEdit}
        />
      ) : null}
      {showDelete ? (
        <TableIconButton
          icon={Trash2}
          label="Delete"
          disabled={disabled}
          className="bg-[#FFEBEE] text-[#FF3B30] hover:bg-[#FFCDD2] dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/60"
          onClick={onDelete}
        />
      ) : null}
    </div>
  );
}

export function PortalActionCell({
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
