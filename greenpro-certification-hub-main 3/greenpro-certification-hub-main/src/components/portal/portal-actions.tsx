import { Eye, Pencil, Trash2 } from "lucide-react";
import { TableIconButton } from "@/components/admin/table-icon-button";
import { PortalTableCell } from "./portal-table";
import { cn } from "@/lib/utils";

interface PortalRowActionsProps {
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showView?: boolean;
  showEdit?: boolean;
  showDelete?: boolean;
}

export function PortalRowActions({
  onView,
  onEdit,
  onDelete,
  showView = true,
  showEdit = true,
  showDelete = true,
}: PortalRowActionsProps) {
  return (
    <div className="flex items-center justify-center gap-1">
      {showView && (
        <TableIconButton
          icon={Eye}
          label="View"
          className="bg-[#E5E5EA]/80 text-[#007AFF] hover:bg-[#D1D1D6]"
          onClick={onView}
        />
      )}
      {showEdit && (
        <TableIconButton
          icon={Pencil}
          label="Edit"
          className="bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7]"
          onClick={onEdit}
        />
      )}
      {showDelete && (
        <TableIconButton
          icon={Trash2}
          label="Delete"
          className="bg-[#FFEBEE] text-[#FF3B30] hover:bg-[#FFCDD2]"
          onClick={onDelete}
        />
      )}
    </div>
  );
}

export function PortalActionCell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <PortalTableCell align="center" className={cn("w-[1%] whitespace-nowrap", className)}>
      {children}
    </PortalTableCell>
  );
}

export function PortalStatusCell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <PortalTableCell align="center" className={cn("w-[1%] whitespace-nowrap", className)}>
      {children}
    </PortalTableCell>
  );
}
