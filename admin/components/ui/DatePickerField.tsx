"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { FILTERS_FLOATING_LAYER_ATTR } from "@/lib/filtersFloatingLayer";
import {
  VALID_TILL_MONTH_FILTER_PLACEHOLDER,
  VALID_TILL_MONTH_PICKER_MONTHS,
  formatValidTillMonthFilterDisplay,
  joinValidTillMonthFilter,
  splitValidTillMonthFilter,
} from "@/lib/validTillDateInput";

export const datePickerInputClassName =
  "h-10 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-emerald-500 dark:focus:ring-emerald-500";

const MENU_GAP = 6;

type DatePickerFieldProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange"
> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** `date` = native day picker. `month` = custom month/year picker (`YYYY-MM`). */
  picker?: "date" | "month";
  labelClassName?: string;
  inputClassName?: string;
};

type MonthYearPickerFieldProps = Pick<
  DatePickerFieldProps,
  "label" | "value" | "onChange" | "className" | "id" | "labelClassName" | "inputClassName" | "disabled"
>;

function MonthYearPickerField({
  label,
  value,
  onChange,
  className,
  id,
  labelClassName,
  inputClassName,
  disabled = false,
}: MonthYearPickerFieldProps) {
  const inputId = id ?? React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const [panelYear, setPanelYear] = React.useState(() => new Date().getFullYear());
  const [menuStyle, setMenuStyle] = React.useState<React.CSSProperties>({});

  const { year, month } = splitValidTillMonthFilter(value);
  const displayValue = formatValidTillMonthFilterDisplay(value);

  React.useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  React.useEffect(() => {
    if (!open) return;
    const parsedYear = Number(year);
    setPanelYear(Number.isFinite(parsedYear) && parsedYear > 0 ? parsedYear : new Date().getFullYear());
  }, [open, year]);

  React.useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const updateViewportMenuPosition = React.useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) return;

    const triggerRect = trigger.getBoundingClientRect();
    const menuHeight = menu.offsetHeight || 280;
    const spaceBelow = window.innerHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;
    const placeAbove = spaceBelow < menuHeight && spaceAbove > spaceBelow;

    setMenuStyle({
      position: "fixed",
      left: triggerRect.left,
      top: placeAbove
        ? Math.max(MENU_GAP, triggerRect.top - menuHeight - MENU_GAP)
        : triggerRect.bottom + MENU_GAP,
      width: Math.max(triggerRect.width, 280),
      zIndex: 10050,
    });
  }, []);

  React.useLayoutEffect(() => {
    if (!open) return;
    updateViewportMenuPosition();
  }, [open, panelYear, updateViewportMenuPosition]);

  React.useEffect(() => {
    if (!open) return;
    const recalc = () => updateViewportMenuPosition();
    window.addEventListener("resize", recalc);
    window.addEventListener("scroll", recalc, true);
    return () => {
      window.removeEventListener("resize", recalc);
      window.removeEventListener("scroll", recalc, true);
    };
  }, [open, updateViewportMenuPosition]);

  const selectMonth = (monthValue: string) => {
    onChange(joinValidTillMonthFilter(String(panelYear), monthValue));
    setOpen(false);
  };

  const selectThisMonth = () => {
    const now = new Date();
    onChange(
      joinValidTillMonthFilter(String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, "0"))
    );
    setOpen(false);
  };

  const menu = open ? (
    <div
      ref={menuRef}
      {...{ [FILTERS_FLOATING_LAYER_ATTR]: "" }}
      style={menuStyle}
      className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900"
      role="dialog"
      aria-label="Choose month and year"
    >
      <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-3 py-2 dark:border-gray-800 dark:bg-gray-800/60">
        <button
          type="button"
          onClick={() => setPanelYear((y) => y - 1)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-600 hover:bg-white hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-900"
          aria-label="Previous year"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">{panelYear}</span>
        <button
          type="button"
          onClick={() => setPanelYear((y) => y + 1)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-600 hover:bg-white hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-900"
          aria-label="Next year"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1 p-2">
        {VALID_TILL_MONTH_PICKER_MONTHS.map((item) => {
          const selected = year === String(panelYear) && month === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => selectMonth(item.value)}
              className={cn(
                "h-9 rounded-md text-sm font-medium transition-colors",
                selected
                  ? "bg-[#3d6b4f] text-white"
                  : "text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-gray-100 px-3 py-2 dark:border-gray-800">
        <button
          type="button"
          onClick={() => {
            onChange("");
            setOpen(false);
          }}
          className="text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={selectThisMonth}
          className="text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          This month
        </button>
      </div>
    </div>
  ) : null;

  const usesCertifiedAccent = Boolean(inputClassName?.includes("28a745"));

  return (
    <div ref={rootRef} className={cn("space-y-1", className)}>
      <label
        htmlFor={inputId}
        className={cn(
          "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-gray-400",
          labelClassName
        )}
      >
        {label}
      </label>
      <div className="relative">
        <button
          ref={triggerRef}
          id={inputId}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => {
            if (disabled) return;
            setOpen((prev) => !prev);
          }}
          className={cn(
            datePickerInputClassName,
            "flex cursor-pointer items-center justify-between gap-2 pr-9 text-left disabled:cursor-not-allowed disabled:opacity-60",
            open &&
              (usesCertifiedAccent
                ? "border-[#28a745] ring-1 ring-[#28a745] dark:border-emerald-500 dark:ring-emerald-500"
                : "border-[#3d6b4f] ring-1 ring-[#3d6b4f] dark:border-emerald-500 dark:ring-emerald-500"),
            inputClassName
          )}
        >
          <span className={cn("truncate", !displayValue && "text-gray-400 dark:text-gray-500")}>
            {displayValue || VALID_TILL_MONTH_FILTER_PLACEHOLDER}
          </span>
        </button>
        <Calendar
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
          aria-hidden
        />
      </div>
      {typeof document !== "undefined" && menu ? createPortal(menu, document.body) : null}
    </div>
  );
}

export function DatePickerField({
  label,
  value,
  onChange,
  className,
  id,
  picker = "date",
  labelClassName,
  inputClassName,
  ...props
}: DatePickerFieldProps) {
  if (picker === "month") {
    return (
      <MonthYearPickerField
        label={label}
        value={value}
        onChange={onChange}
        className={className}
        id={id}
        labelClassName={labelClassName}
        inputClassName={inputClassName}
        disabled={props.disabled}
      />
    );
  }

  const inputId = id ?? React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleWrapperClick = () => {
    if (props.disabled) return;
    inputRef.current?.focus();
    if (typeof inputRef.current?.showPicker === "function") {
      inputRef.current.showPicker();
    }
  };

  return (
    <div
      className={cn("cursor-pointer space-y-1", className)}
      onClick={handleWrapperClick}
    >
      <label
        htmlFor={inputId}
        className={cn(
          "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-gray-400",
          labelClassName
        )}
      >
        {label}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(datePickerInputClassName, inputClassName)}
        {...props}
      />
    </div>
  );
}
