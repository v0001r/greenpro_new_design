"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import { cn } from "@/lib/cn";
import { FILTERS_FLOATING_LAYER_ATTR } from "@/lib/filtersFloatingLayer";
import { FILTER_DROPDOWN_MENU_ATTR } from "@/components/ui/filters/filterDropdownOverlay";

export type SingleSelectOption = { value: string; label: string };

type SingleSelectDropdownProps = {
  id?: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: SingleSelectOption[];
  searchable?: boolean;
  searchPlaceholder?: string;
  /** "full" = tall list. "scroll" = scrollbar. "short" = ~6 items visible with scroll */
  listScroll?: "full" | "scroll" | "short";
  className?: string;
  /** Tailwind class for dropdown min width, e.g. "min-w-[280px]" */
  dropdownMinWidth?: string;
  /** Validation message shown below the control */
  errorMessage?: string;
  /** Validation text class override */
  errorClassName?: string;
  /** Override label styling (defaults to uppercase filter style). */
  labelClassName?: string;
  /**
   * "filter" = green highlight when a value is selected (toolbar filters).
   * "form" = same neutral text/border as text inputs (e.g. event time fields).
   */
  variant?: "filter" | "form";
  /** "viewport" portals the menu and flips up/down based on available space. */
  dropdownPosition?: "default" | "viewport";
  /** Shown when `value` is empty (form filters use "All …"; forms use e.g. "Select Year"). */
  placeholder?: string;
  disabled?: boolean;
};

const MENU_GAP = 6;

export function SingleSelectDropdown({
  id,
  label,
  required = false,
  value,
  onChange,
  options,
  searchable = true,
  searchPlaceholder = "Search...",
  listScroll = "scroll",
  className,
  dropdownMinWidth,
  errorMessage,
  errorClassName,
  labelClassName,
  variant = "filter",
  dropdownPosition = variant === "form" ? "viewport" : "default",
  placeholder,
  disabled = false,
}: SingleSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [openUpward, setOpenUpward] = useState(false);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const didSelectOnMouseDownRef = useRef(false);
  const useViewportPortal = dropdownPosition === "viewport";

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (ref.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
      setQuery("");
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((o) => o.value === value);
  const emptyOptionLabel = options.find((o) => o.value === "")?.label;
  const placeholderLabel =
    placeholder ?? emptyOptionLabel ?? (variant === "form" ? "Select" : "All");
  const selectedLabel = value
    ? selectedOption?.label ?? value
    : placeholderLabel;

  const isFilterSelected =
    variant === "filter" &&
    !!selectedOption &&
    selectedOption.label !== "All" &&
    value !== "";
  const isFormPlaceholder = variant === "form" && !value;

  const filtered = useMemo(() => {
    if (!searchable) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, searchable, query]);

  const selectOption = (optValue: string) => {
    onChange(optValue);
    setOpen(false);
    setQuery("");
  };

  const updateViewportMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) return;

    const triggerRect = trigger.getBoundingClientRect();
    const menuHeight = menu.offsetHeight || 240;
    const spaceBelow = window.innerHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;
    const placeAbove = spaceBelow < menuHeight && spaceAbove > spaceBelow;
    setOpenUpward(placeAbove);

    if (placeAbove) {
      setMenuStyle({
        position: "fixed",
        left: triggerRect.left,
        top: Math.max(MENU_GAP, triggerRect.top - menuHeight - MENU_GAP),
        width: triggerRect.width,
        zIndex: 10050,
      });
    } else {
      setMenuStyle({
        position: "fixed",
        left: triggerRect.left,
        top: triggerRect.bottom + MENU_GAP,
        width: triggerRect.width,
        zIndex: 10050,
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!open || !useViewportPortal) return;
    updateViewportMenuPosition();
  }, [open, useViewportPortal, updateViewportMenuPosition, filtered.length, query]);

  useEffect(() => {
    if (!open || !useViewportPortal) {
      if (!useViewportPortal) setOpenUpward(false);
      return;
    }

    const recalc = () => updateViewportMenuPosition();
    window.addEventListener("resize", recalc);
    window.addEventListener("scroll", recalc, true);
    return () => {
      window.removeEventListener("resize", recalc);
      window.removeEventListener("scroll", recalc, true);
    };
  }, [open, useViewportPortal, updateViewportMenuPosition, filtered.length]);

  useEffect(() => {
    if (!open || useViewportPortal) return;

    const recalcDirection = () => {
      if (!ref.current || !menuRef.current) return;
      const triggerRect = ref.current.getBoundingClientRect();
      const menuHeight = menuRef.current.offsetHeight || 240;
      const spaceBelow = window.innerHeight - triggerRect.bottom;
      const spaceAbove = triggerRect.top;
      setOpenUpward(spaceBelow < menuHeight && spaceAbove > spaceBelow);
    };

    recalcDirection();
    window.addEventListener("resize", recalcDirection);
    window.addEventListener("scroll", recalcDirection, true);
    return () => {
      window.removeEventListener("resize", recalcDirection);
      window.removeEventListener("scroll", recalcDirection, true);
    };
  }, [open, useViewportPortal, filtered.length]);

  const menuPanel = open ? (
    <div
      ref={menuRef}
      {...{ [FILTERS_FLOATING_LAYER_ATTR]: "" }}
      {...(useViewportPortal ? { [FILTER_DROPDOWN_MENU_ATTR]: "" } : {})}
      className={cn(
        "overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900",
        useViewportPortal ? "fixed" : "absolute left-0 z-[10050] w-full",
        !useViewportPortal && (openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"),
        dropdownMinWidth ?? "min-w-[180px]"
      )}
      style={useViewportPortal ? menuStyle : undefined}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {searchable && (
        <div className="border-b border-gray-200 p-2 dark:border-gray-700">
          <div className="relative">
            <FiSearch
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-lg border border-gray-200 bg-white py-1.5 pl-8 pr-2.5 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
            />
          </div>
        </div>
      )}

      <div
        className={cn(
          "py-1",
          listScroll === "full" && "max-h-[70vh] overflow-y-auto",
          listScroll === "scroll" && "max-h-[180px] overflow-y-auto",
          listScroll === "short" && "max-h-[216px] overflow-y-auto"
        )}
      >
        {filtered.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value || "all"}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                didSelectOnMouseDownRef.current = true;
                selectOption(opt.value);
              }}
              onClick={() => {
                if (didSelectOnMouseDownRef.current) {
                  didSelectOnMouseDownRef.current = false;
                  return;
                }
                selectOption(opt.value);
              }}
              className={cn(
                "flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm transition-colors",
                active
                  ? "bg-gray-100 text-[#2d5a45] dark:bg-gray-800 dark:text-emerald-400"
                  : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800/70"
              )}
            >
              <span className="min-w-0 truncate">{opt.label}</span>
            </button>
          );
        })}

        {filtered.length === 0 && (
          <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">No results</div>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div className={cn("relative", className)} ref={ref}>
      <label
        className={cn(
          labelClassName ??
            "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-gray-400"
        )}
      >
        {label}
        {required ? <span className="ml-1 text-red-500">*</span> : null}
      </label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        aria-invalid={!!errorMessage}
        aria-required={required || undefined}
        className={cn(
          "flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 text-left text-sm outline-none transition-colors focus:ring-1",
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
          variant === "form" ? "h-10 py-2" : "py-2",
          errorMessage
            ? "border-red-500 bg-white text-gray-800 focus:border-red-500 focus:ring-red-500 dark:border-red-500 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-red-500 dark:focus:ring-red-500"
            : variant === "form"
              ? "border-gray-300 bg-white text-gray-900 focus:border-[#28a745] focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-[#28a745] dark:focus:ring-[#28a745]"
              : isFilterSelected
                ? "border-gray-200 bg-gray-100 text-[#2d5a45] focus:border-[#2d5a45] focus:ring-[#2d5a45] dark:border-gray-700 dark:bg-gray-800 dark:text-emerald-400 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/60"
                : "border-gray-200 bg-white text-gray-800 focus:border-[#3d6b4f] focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
        )}
      >
        <span
          className={cn(
            "min-w-0 truncate",
            variant === "form"
              ? isFormPlaceholder
                ? "text-gray-500 dark:text-gray-400"
                : "text-gray-900 dark:text-gray-100"
              : isFilterSelected
                ? "text-[#2d5a45] dark:text-emerald-400"
                : !value && "text-gray-500 dark:text-gray-400"
          )}
        >
          {selectedLabel}
        </span>
        <FiChevronDown
          size={16}
          className={cn(
            "shrink-0 transition-transform",
            variant === "form"
              ? "text-gray-500 dark:text-gray-400"
              : isFilterSelected
                ? "text-[#2d5a45] dark:text-emerald-400"
                : "text-gray-500 dark:text-gray-400",
            open && "rotate-180"
          )}
        />
      </button>

      {errorMessage ? (
        <p
          className={cn("mt-1 text-sm text-red-600 dark:text-red-400", errorClassName)}
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      {useViewportPortal && typeof document !== "undefined"
        ? menuPanel && createPortal(menuPanel, document.body)
        : menuPanel}
    </div>
  );
}
