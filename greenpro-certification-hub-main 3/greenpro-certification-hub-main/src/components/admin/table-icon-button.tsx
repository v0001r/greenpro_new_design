import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface TableIconButtonProps {
  icon: LucideIcon;
  label: string;
  className: string;
  onClick?: () => void;
}

/** Minimal iOS-style icon control */
export function TableIconButton({ icon: Icon, label, className, onClick }: TableIconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "icon-btn-interactive flex h-8 w-8 items-center justify-center rounded-[10px]",
        className
      )}
    >
      <Icon className="h-[15px] w-[15px] stroke-[2]" />
    </button>
  );
}
