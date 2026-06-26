import { portalTableCellMutedClass } from "@/components/portal/portal-table";
import { cn } from "@/lib/cn";

export function PortalTableEmptyRow({
  colSpan,
  message,
  className,
}: {
  colSpan: number;
  message: string;
  className?: string;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className={cn("px-4 py-12 text-center text-sm", portalTableCellMutedClass, className)}
      >
        {message}
      </td>
    </tr>
  );
}
