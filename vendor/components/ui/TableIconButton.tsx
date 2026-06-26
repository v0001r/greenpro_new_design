"use client";

import type { LucideIcon } from "lucide-react";
import { useVendorFormBusy } from "@/context/VendorFormBusyContext";
import { cn } from "@/lib/cn";
import { Tooltip } from "@/components/ui/Tooltip";
import { isPromiseLike, runWithVendorFormBusy } from "@/lib/vendorFormBusyStore";

type TableIconButtonProps = {
  icon: LucideIcon;
  label: string;
  className: string;
  onClick?: () => void | Promise<void>;
  disabled?: boolean;
};

export function TableIconButton({
  icon: Icon,
  label,
  className,
  onClick,
  disabled = false,
}: TableIconButtonProps) {
  const formBusy = useVendorFormBusy();
  const isDisabled = disabled || formBusy;

  const handleClick = () => {
    if (isDisabled || !onClick) return;
    const result = onClick();
    if (isPromiseLike(result)) {
      void runWithVendorFormBusy(() => Promise.resolve(result));
    }
  };

  const button = (
    <button
      type="button"
      aria-label={label}
      onClick={handleClick}
      disabled={isDisabled}
      className={cn(
        "icon-btn-interactive flex h-8 w-8 items-center justify-center rounded-[10px] transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
    >
      <Icon className="h-[15px] w-[15px] stroke-[2] stroke-current" />
    </button>
  );

  return (
    <Tooltip content={label} side="bottom">
      {isDisabled ? <span className="inline-flex">{button}</span> : button}
    </Tooltip>
  );
}
