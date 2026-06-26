"use client";

import * as React from "react";
import { useVendorFormBusy } from "@/context/VendorFormBusyContext";
import { cn } from "@/lib/cn";
import {
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
  adminToolbarButtonClassName,
} from "@/lib/filterButtonStyles";
import { isPromiseLike, runWithVendorFormBusy } from "@/lib/vendorFormBusyStore";

export type ButtonVariant = "primary" | "outline" | "filter" | "ghost" | "icon" | "default";
export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  primary: adminPrimaryButtonClassName,
  default: adminPrimaryButtonClassName,
  outline: adminSecondaryButtonClassName,
  filter: adminToolbarButtonClassName,
  ghost: "rounded-xl hover:bg-[#F9FAFB] hover:text-[#1C1C1E]",
  icon: "h-9 w-9 rounded-xl text-gray-600 hover:bg-gray-100",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "",
  md: "",
  lg: "h-11 rounded-xl px-8 text-base",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type, disabled, onClick, ...props }, ref) => {
    const formBusy = useVendorFormBusy();
    const isDisabled = Boolean(disabled || formBusy);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (isDisabled) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (!onClick) return;

      const result = onClick(event);
      if (isPromiseLike(result)) {
        void runWithVendorFormBusy(() => Promise.resolve(result));
      }
    };

    return (
      <button
        ref={ref}
        type={type ?? "button"}
        disabled={isDisabled}
        onClick={onClick ? handleClick : undefined}
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]/25 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
