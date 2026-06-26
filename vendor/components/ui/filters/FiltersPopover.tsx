"use client";

import * as React from "react";
import { Filter } from "lucide-react";
import { CiFilter } from "react-icons/ci";
import { cn } from "@/lib/cn";
import {
  adminFilterButtonClassName,
  filterButtonActiveClassName,
} from "@/lib/filterButtonStyles";

export type FiltersPopoverAlign = "start" | "end";
export type FiltersPopoverVariant = "default" | "portal";

import { isInsideFiltersFloatingLayer } from "@/lib/filtersFloatingLayer";

type Props = {
  title?: string;
  buttonLabel?: string;
  isActive?: boolean;
  activeFilterCount?: number;
  variant?: FiltersPopoverVariant;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  panelWidthPx?: number;
  align?: FiltersPopoverAlign;
  buttonAlign?: FiltersPopoverAlign;
  actions?: React.ReactNode;
  panelClassName?: string;
  titleClassName?: string;
  triggerDisabled?: boolean;
  children: React.ReactNode;
};

export function FiltersPopover({
  title = "Filters",
  buttonLabel = "Filters",
  isActive = false,
  activeFilterCount = 0,
  variant = "default",
  open: openProp,
  onOpenChange,
  panelWidthPx = 360,
  align = "end",
  buttonAlign = "end",
  actions,
  panelClassName,
  titleClassName,
  triggerDisabled = false,
  children,
}: Props) {
  const [openInternal, setOpenInternal] = React.useState(false);
  const isControlled = openProp !== undefined && onOpenChange !== undefined;
  const open = isControlled ? openProp : openInternal;
  const setOpen = isControlled
    ? (v: boolean | ((prev: boolean) => boolean)) =>
        onOpenChange!(typeof v === "function" ? v(open) : v)
    : setOpenInternal;

  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const [panelPos, setPanelPos] = React.useState<{ top: number; left: number; width: number } | null>(
    null
  );

  React.useEffect(() => {
    if (!open) return;
    const el = buttonRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const top = rect.bottom + 12;
      const margin = 12;
      const effectiveWidth = Math.min(panelWidthPx, Math.max(240, window.innerWidth - margin * 2));
      let left = align === "start" ? rect.left : rect.right - effectiveWidth;
      const maxLeft = window.innerWidth - effectiveWidth - margin;
      left = Math.max(margin, Math.min(left, maxLeft));
      setPanelPos({ top, left, width: effectiveWidth });
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, align, panelWidthPx]);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (buttonRef.current?.contains(target)) return;
      if (isInsideFiltersFloatingLayer(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, setOpen]);

  const filtersHighlighted = open || isActive || activeFilterCount > 0;

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "flex flex-wrap items-center gap-2",
          buttonAlign === "start" ? "justify-start" : "justify-end"
        )}
      >
        <div className="relative">
          <button
            type="button"
            disabled={triggerDisabled}
            onClick={() => {
              if (triggerDisabled) return;
              setOpen((o) => !o);
            }}
            ref={buttonRef}
            className={cn(
              filtersHighlighted ? filterButtonActiveClassName : adminFilterButtonClassName,
              triggerDisabled && "cursor-not-allowed opacity-50"
            )}
          >
            {variant === "portal" ? (
              <Filter
                className={cn(
                  "mr-1.5 h-4 w-4 shrink-0",
                  filtersHighlighted ? "text-[#15803D]" : undefined
                )}
              />
            ) : (
              <CiFilter size={20} />
            )}
            {buttonLabel}
            {variant === "portal" && activeFilterCount > 0 ? (
              <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#15803D] px-1 text-[11px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </button>

          {open && panelPos ? (
            <div
              ref={panelRef}
              className={cn(
                "fixed z-50 max-w-[calc(100vw-24px)] rounded-lg border border-gray-200 bg-white p-4 shadow-sm",
                panelClassName
              )}
              style={{ top: panelPos.top, left: panelPos.left, width: panelPos.width }}
            >
              <div className="mb-3">
                <h2
                  className={cn(
                    "text-xs font-semibold tracking-wide text-gray-500",
                    titleClassName
                  )}
                >
                  {title}
                </h2>
              </div>
              {children}
            </div>
          ) : null}
        </div>
        {actions}
      </div>
    </div>
  );
}
