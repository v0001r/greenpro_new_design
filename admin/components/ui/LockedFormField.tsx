"use client";

import type { ReactNode } from "react";
import { FiLock } from "react-icons/fi";
import { cn } from "@/lib/cn";

type LockedFormFieldProps = {
  id?: string;
  label: string;
  value: string;
  required?: boolean;
  labelIcon?: ReactNode;
  labelClassName?: string;
  className?: string;
  title?: string;
  hint?: string;
};

export function LockedFormField({
  id,
  label,
  value,
  required = false,
  labelIcon,
  labelClassName,
  className,
  title,
  hint,
}: LockedFormFieldProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <label
        htmlFor={id}
        className={cn(
          "flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400",
          labelClassName
        )}
      >
        {labelIcon ? <span className="shrink-0 text-gray-400">{labelIcon}</span> : null}
        <span>
          {label}
          {required ? <span className="ml-1 text-red-500">*</span> : null}
        </span>
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          value={value}
          readOnly
          disabled
          tabIndex={-1}
          title={title}
          className="h-10 w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-50 px-3 pr-10 text-sm text-gray-500 outline-none dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-400"
        />
        <FiLock
          size={16}
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
        />
      </div>
      {hint ? (
        <p className="text-xs text-gray-500 dark:text-gray-400">{hint}</p>
      ) : null}
    </div>
  );
}
