"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

const labelClassName =
  "block text-sm font-medium uppercase tracking-wide text-gray-500 dark:text-white";

const inputClassName =
  "w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-base text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-300 focus:ring-1 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-gray-600 dark:focus:ring-gray-600";

const PICKER_TYPES = ["date", "datetime-local", "time", "month", "week"];

type FormInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "className"
> & {
  id: string;
  label: string;
  error?: string;
  className?: string;
};

export function FormInput({
  id,
  label,
  error,
  className,
  type,
  ...props
}: FormInputProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const isPickerType = type && PICKER_TYPES.includes(type);

  const handleInputClick = (e: React.MouseEvent<HTMLInputElement>) => {
    if (isPickerType && e.currentTarget && typeof e.currentTarget.showPicker === "function") {
      try {
        e.currentTarget.showPicker();
      } catch {
        // showPicker requires a user gesture; ignore if not allowed
      }
    }
    props.onClick?.(e);
  };

  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <div className={cn(isPickerType && "cursor-pointer w-full")}>
        <input
          ref={inputRef}
          id={id}
          type={type}
          className={cn(inputClassName, error && "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500")}
          aria-invalid={!!error}
          {...props}
          onClick={handleInputClick}
        />
      </div>
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
