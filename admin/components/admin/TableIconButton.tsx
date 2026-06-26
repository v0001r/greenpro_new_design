"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { Tooltip } from "@/components/ui/Tooltip";

type TableIconButtonProps = {
  icon: LucideIcon;
  label: string;
  className: string;
  onClick?: () => void;
  disabled?: boolean;
};

/** Minimal iOS-style icon control for portal tables */
export function TableIconButton({
  icon: Icon,
  label,
  className,
  onClick,
  disabled = false,
}: TableIconButtonProps) {
  const button = (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "icon-btn-interactive flex h-8 w-8 items-center justify-center rounded-[10px] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
    >
      <Icon className="h-[15px] w-[15px] stroke-[2]" />
    </button>
  );

  return (
    <Tooltip content={label} side="bottom">
      {disabled ? <span className="inline-flex">{button}</span> : button}
    </Tooltip>
  );
}
