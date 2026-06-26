"use client";

import { cn } from "@/lib/cn";

type UrnStatusBadgeVariant = "success" | "warning" | "danger" | "neutral" | "info";

const variantClass: Record<UrnStatusBadgeVariant, string> = {
  success: "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300",
  warning: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200",
  danger: "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300",
  neutral: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  info: "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
};

export function UrnStatusBadge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: UrnStatusBadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        variantClass[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function statusLabelToBadgeVariant(label: string): UrnStatusBadgeVariant {
  const lower = label.toLowerCase();
  if (lower.includes("approv") || lower.includes("certif") || lower.includes("complete")) return "success";
  if (lower.includes("reject") || lower.includes("fail")) return "danger";
  if (lower.includes("pending") || lower.includes("progress") || lower.includes("review")) return "warning";
  return "neutral";
}
