import { portalTableNameTextClass } from "@/components/portal/portal-table";
import { cn } from "@/lib/cn";

type TableNameCellProps = {
  children: React.ReactNode;
  className?: string;
  title?: string;
};

/** Wraps long name/title values onto the next line inside admin tables. */
export function TableNameCell({ children, className, title }: TableNameCellProps) {
  return (
    <span className={cn(portalTableNameTextClass, className)} title={title}>
      {children}
    </span>
  );
}
