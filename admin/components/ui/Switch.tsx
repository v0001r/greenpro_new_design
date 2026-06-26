"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

/** Active toggle track — vibrant mint green matching hub reference */
export const SWITCH_ACTIVE_COLOR = "#00C896";
export const SWITCH_INACTIVE_COLOR = "#FF3B30";

export type SwitchProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "role" | "aria-checked"
> & {
  checked: boolean;
  size?: "xs" | "sm" | "md";
};

export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ className, checked, size = "md", style, ...props }, ref) => {
    const track =
      size === "xs" ? "h-4 w-8" : size === "sm" ? "h-5 w-10" : "h-6 w-11";
    const knob =
      size === "xs"
        ? "left-0.5 h-3 w-3"
        : size === "sm"
          ? "left-0.5 h-4 w-4"
          : "left-1 h-4 w-4";
    const knobTranslate = size === "xs" ? "translate-x-4" : "translate-x-5";

    return (
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={checked}
        className={cn(
          "relative inline-flex shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2",
          checked ? "focus:ring-[#00C896]/30 dark:focus:ring-[#00C896]/30" : "focus:ring-[#FF3B30]/30 dark:focus:ring-[#FF3B30]/30",
          track,
          className
        )}
        style={{
          backgroundColor: checked ? SWITCH_ACTIVE_COLOR : SWITCH_INACTIVE_COLOR,
          ...style,
        }}
        {...props}
      >
        <span
          className={cn(
            "pointer-events-none absolute top-1/2 inline-block -translate-y-1/2 transform rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.18),0_0_0_0.5px_rgba(0,0,0,0.04)] transition-transform duration-200",
            knob,
            checked ? knobTranslate : "translate-x-0"
          )}
        />
      </button>
    );
  }
);

Switch.displayName = "Switch";
