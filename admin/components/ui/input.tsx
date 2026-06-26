"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  className?: string;
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, "aria-invalid": ariaInvalid, ...props }, ref) => {
    const invalid = ariaInvalid === true || ariaInvalid === "true";

    return (
      <input
        ref={ref}
        aria-invalid={ariaInvalid}
        className={cn(
          "flex w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:ring-1 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500",
          invalid
            ? "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
            : "border-gray-200 focus:ring-emerald-500 dark:border-gray-700",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";

