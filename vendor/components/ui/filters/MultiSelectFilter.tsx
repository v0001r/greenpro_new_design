"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import { cn } from "@/lib/cn";

export type MultiSelectFilterOption = {
  value: string;
  label: string;
};

type MultiSelectFilterProps = {
  label: string;
  /** Shown in the trigger when nothing is selected (muted). Defaults to `label`. */
  placeholder?: string;
  values: string[];
  onChange: (values: string[]) => void;
  options: MultiSelectFilterOption[];
  showSelectAll?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
  dropdownWidthClassName?: string;
  minWidthClassName?: string;
  disabled?: boolean;
};

export function MultiSelectFilter({
  label,
  placeholder,
  values,
  onChange,
  options,
  showSelectAll = false,
  searchable = false,
  searchPlaceholder = "Search...",
  className,
  dropdownWidthClassName,
  minWidthClassName,
  disabled = false,
}: MultiSelectFilterProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedLabels = useMemo(() => {
    const map = new Map(options.map((o) => [o.value, o.label] as const));
    return values.map((v) => map.get(v)).filter(Boolean) as string[];
  }, [values, options]);

  const displayValue =
    selectedLabels.length === 0 ? "All" : String(selectedLabels.length);

  const triggerMainText =
    selectedLabels.length === 0 ? (placeholder ?? label) : label;

  const filtered = useMemo(() => {
    if (!searchable) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, searchable, query]);

  const allOptionValues = useMemo(() => options.map((o) => o.value), [options]);
  const allSelected =
    allOptionValues.length > 0 && allOptionValues.every((value) => values.includes(value));

  const toggleValue = (v: string) => {
    if (disabled) return;
    if (values.includes(v)) onChange(values.filter((x) => x !== v));
    else onChange([...values, v]);
  };

  return (
    <div className={cn("relative", className)} ref={ref}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-sm text-gray-800 outline-none transition-colors focus:border-[#3d6b4f] focus:ring-1 focus:ring-[#3d6b4f] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-emerald-500 dark:focus:ring-emerald-500",
          open
            ? "border-[#2d5a45] ring-1 ring-[#2d5a45]/25 dark:border-emerald-600 dark:ring-emerald-600/30"
            : "border-gray-200 dark:border-gray-700",
          disabled ? "cursor-not-allowed opacity-60" : "",
          minWidthClassName ?? "min-w-[170px]"
        )}
        aria-label={label}
        aria-expanded={open}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <span
            className={cn(
              "truncate",
              selectedLabels.length === 0 && "text-gray-500 dark:text-gray-400"
            )}
          >
            {triggerMainText}
          </span>
          {selectedLabels.length > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#28a745]/10 px-1.5 text-xs font-semibold text-[#28a745] dark:bg-[#28a745]/15 dark:text-[#28a745]">
              {displayValue}
            </span>
          )}
        </span>
        <FiChevronDown
          size={18}
          className={cn(
            "shrink-0 text-gray-500 transition-transform dark:text-gray-400",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          className={cn(
            "absolute left-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900",
            dropdownWidthClassName ?? "w-full min-w-[200px]"
          )}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {searchable && (
            <div className="border-b border-gray-200 p-3 dark:border-gray-700">
              <div className="relative">
                <FiSearch
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  disabled={disabled}
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-300 focus:ring-1 focus:ring-gray-300 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-gray-600 dark:focus:ring-gray-600"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto py-1">
            {showSelectAll ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() => !disabled && onChange(allSelected ? [] : allOptionValues)}
                className={cn(
                  "flex w-full items-start gap-3 px-4 py-2.5 text-left text-sm transition-colors",
                  allSelected
                    ? "bg-gray-100 text-[#2d5a45] dark:bg-gray-800 dark:text-emerald-400"
                    : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800/70"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] leading-none",
                    allSelected
                      ? "border-[#28a745] bg-[#28a745] text-white dark:border-[#28a745] dark:bg-[#28a745]"
                      : "border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900"
                  )}
                >
                  {allSelected ? "✓" : ""}
                </span>
                <span className="min-w-0 flex-1 whitespace-normal break-words font-medium leading-snug">
                  Select All
                </span>
              </button>
            ) : null}
            {filtered.map((opt) => {
              const active = values.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleValue(opt.value)}
                  className={cn(
                    "flex w-full items-start gap-3 px-4 py-2.5 text-left text-sm transition-colors",
                    active
                      ? "bg-gray-100 text-[#2d5a45] dark:bg-gray-800 dark:text-emerald-400"
                      : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800/70"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] leading-none",
                      active
                        ? "border-[#28a745] bg-[#28a745] text-white dark:border-[#28a745] dark:bg-[#28a745]"
                        : "border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900"
                    )}
                  >
                    {active ? "✓" : ""}
                  </span>
                  <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
                    {opt.label}
                  </span>
                </button>
              );
            })}

            {filtered.length === 0 && (
              <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                No results
              </div>
            )}
          </div>

          <div className="border-t border-gray-200 p-3 dark:border-gray-700">
            <button
              type="button"
              disabled={disabled}
              onClick={() => !disabled && onChange([])}
              className="text-sm font-medium text-[#3d6b4f] transition-colors hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-emerald-400"
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

