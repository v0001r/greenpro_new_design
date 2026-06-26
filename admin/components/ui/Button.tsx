"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";
import {
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
  adminToolbarButtonClassName,
} from "@/lib/adminBrandStyles";

export type ButtonVariant = "primary" | "outline" | "filter" | "ghost" | "icon";
export type ButtonSize = "sm" | "md" | "lg";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]/25 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: adminPrimaryButtonClassName,
        outline: adminSecondaryButtonClassName,
        filter: adminToolbarButtonClassName,
        ghost: "rounded-xl hover:bg-[#F9FAFB] hover:text-[#1C1C1E] dark:hover:bg-gray-800 dark:hover:text-gray-100",
        icon: "h-9 w-9 rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800",
      },
      size: {
        sm: "",
        md: "",
        lg: "h-11 rounded-xl px-8 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
  };

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type, ...props }, ref) => {
    const resolvedType = type ?? ("button" as const);

    return (
      <button
        ref={ref}
        type={resolvedType}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
