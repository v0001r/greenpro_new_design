"use client";

import { cn } from "@/lib/cn";

type StatusBadgeVariant = "success" | "warning" | "destructive" | "default" | "info";

const variantClasses: Record<StatusBadgeVariant, string> = {
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  destructive: "bg-red-50 text-red-600",
  info: "bg-blue-50 text-blue-700",
  default: "bg-gray-100 text-gray-600",
};

export function StatusBadge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: StatusBadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-tight",
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
