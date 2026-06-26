"use client";

import * as React from "react";
import * as ReactDOM from "react-dom";
import { cn } from "@/lib/cn";

type TooltipProps = {
  content: React.ReactNode;
  children: React.ReactElement;
  /** Preferred position; may flip to avoid overflow */
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
  /** Allow wrapping for long text (e.g. banner description preview). */
  multiline?: boolean;
};

const ashTooltipClass =
  "fixed z-[90] rounded-md bg-[#6b7280] px-2.5 py-1.5 text-xs font-medium text-white shadow-md dark:bg-[#4b5563]";

export function Tooltip({
  content,
  children,
  side = "bottom",
  className,
  multiline = false,
}: TooltipProps) {
  const [visible, setVisible] = React.useState(false);
  const [coords, setCoords] = React.useState<{ top: number; left: number } | null>(null);
  const wrapperRef = React.useRef<HTMLSpanElement>(null);

  const updatePosition = React.useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const offset = 8;

    let top = 0;
    let left = 0;

    if (side === "top") {
      top = rect.top - offset;
      left = rect.left + rect.width / 2;
    } else if (side === "bottom") {
      top = rect.bottom + offset;
      left = rect.left + rect.width / 2;
    } else if (side === "left") {
      top = rect.top + rect.height / 2;
      left = rect.left - offset;
    } else {
      // right
      top = rect.top + rect.height / 2;
      left = rect.right + offset;
    }

    setCoords({ top, left });
  }, [side]);

  React.useEffect(() => {
    if (!visible) return;
    updatePosition();
    const handleScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [visible, updatePosition]);

  React.useEffect(() => {
    if (!visible) return;
    const hide = () => setVisible(false);
    document.addEventListener("pointerdown", hide, true);
    return () => document.removeEventListener("pointerdown", hide, true);
  }, [visible]);

  const tooltipNode =
    visible && coords
      ? ReactDOM.createPortal(
          <span
            role="tooltip"
            className={cn(
              ashTooltipClass,
              multiline
                ? "max-w-sm whitespace-normal break-words text-left leading-snug"
                : "whitespace-nowrap",
              side === "top" || side === "bottom"
                ? "-translate-x-1/2"
                : "-translate-y-1/2"
            )}
            style={{ top: coords.top, left: coords.left }}
          >
            {content}
          </span>,
          document.body
        )
      : null;

  return (
    <span
      ref={wrapperRef}
      className={cn("relative inline-flex", className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onPointerDown={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {tooltipNode}
    </span>
  );
}
