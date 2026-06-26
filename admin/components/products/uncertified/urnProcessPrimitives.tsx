"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { LockedFormField } from "@/components/ui/LockedFormField";
import { urnDetailsTheme } from "@/components/products/urn-details/urnDetailsTheme";

export function UrnInput({
  className,
  readOnly,
  disabled,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  const locked = readOnly || disabled;
  return (
    <input
      readOnly={readOnly}
      disabled={disabled}
      tabIndex={locked ? -1 : props.tabIndex}
      aria-readonly={locked ? true : props["aria-readonly"]}
      className={cn(
        "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 outline-none focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745]/30 dark:border-gray-700 dark:bg-gray-950",
        urnDetailsTheme.formInput,
        locked &&
          "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-600 focus:border-gray-200 focus:ring-0 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300",
        className
      )}
      {...props}
    />
  );
}

/** Non-editable computed amount — locked input with gray background + padlock (profile-style). */
export function UrnReadOnlyAmountField({
  label,
  value,
  labelClassName,
}: {
  label: string;
  value: string;
  labelClassName?: string;
}) {
  return (
    <LockedFormField
      label={label}
      value={value || "0"}
      labelClassName={cn(
        "normal-case !text-xs !font-bold !tracking-[0.06em] text-gray-500 dark:text-gray-400",
        labelClassName
      )}
    />
  );
}

export function UrnLabel({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(urnDetailsTheme.formLabel, className)}
      {...props}
    />
  );
}

export function UrnTextarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-[80px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 outline-none focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745]/30 dark:border-gray-700 dark:bg-gray-950",
        urnDetailsTheme.formInput,
        className
      )}
      {...props}
    />
  );
}

type UrnDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
};

export function UrnDialog({ open, onOpenChange, title, children }: UrnDialogProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={() => onOpenChange(false)}
      role="presentation"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="urn-dialog-title"
      >
        <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <h2 id="urn-dialog-title" className="text-base font-semibold text-gray-900 dark:text-gray-100">
            {title}
          </h2>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

