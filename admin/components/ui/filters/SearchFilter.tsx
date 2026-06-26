"use client";

import { FiSearch } from "react-icons/fi";
import { cn } from "@/lib/cn";

type SearchFilterProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

export function SearchFilter({
  value,
  onChange,
  onSubmit,
  placeholder = "Search by name or email",
  className,
  disabled,
}: SearchFilterProps) {
  const hasValue = value.trim().length > 0;

  return (
    <div
      className={cn(
        "relative w-full max-w-sm",
        className
      )}
    >
      <FiSearch
        size={18}
        className={cn(
          "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 transition-colors",
          hasValue
            ? "text-[#155724] dark:text-emerald-300"
            : "text-gray-500 dark:text-gray-400"
        )}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && onSubmit) {
            e.preventDefault();
            onSubmit();
          }
        }}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(
          "h-10 w-full rounded-lg border pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-gray-400 dark:placeholder:text-gray-500",
          hasValue
            ? "border-[#28a745] bg-[#e8f5e9] text-[#155724] focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745]/40 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-100 dark:focus:border-emerald-500 dark:focus:ring-emerald-500/40"
            : "border-gray-200 bg-white text-gray-800 focus:border-gray-300 focus:ring-1 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-gray-600 dark:focus:ring-gray-600"
        )}
      />
    </div>
  );
}

