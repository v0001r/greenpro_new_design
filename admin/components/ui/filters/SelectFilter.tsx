"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import { cn } from "@/lib/cn";

export type SelectFilterOption = {
  value: string;
  label: string;
};

type SelectFilterProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectFilterOption[];
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
  valueFont?: "normal" | "semibold";
  dropdownWidthClassName?: string;
  /** When true, only show the selected value in the trigger (no label) */
  hideLabel?: boolean;
};

export function SelectFilter({
  label,
  value,
  onChange,
  options,
  searchable = false,
  searchPlaceholder = "Search...",
  className,
  valueFont = "semibold",
  dropdownWidthClassName,
  hideLabel = false,
}: SelectFilterProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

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

  const selectedLabel =
    options.find((o) => o.value === value)?.label ?? "Select";

  const filtered = useMemo(() => {
    if (!searchable) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, searchable, query]);

  return (
    <div className={cn("relative", className)} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-10 w-full min-w-[170px] items-center gap-2 px-1 text-sm font-medium transition-colors focus:outline-none focus:ring-0",
          open
            ? "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            : "bg-transparent text-gray-700 hover:text-[#3d6b4f] dark:text-gray-300 dark:hover:text-emerald-400"
        )}
        aria-label={label}
        aria-expanded={open}
      >
        <span className="min-w-0 truncate">
          {!hideLabel && <>{label}{" "}</>}
          <span
            className={cn(
              valueFont === "semibold" ? "font-semibold" : "font-normal",
              "text-gray-900 dark:text-gray-100"
            )}
          >
            {selectedLabel}
          </span>
        </span>
        <FiChevronDown
          size={18}
          className={cn(
            "shrink-0 transition-transform",
            open
              ? "text-white dark:text-white"
              : "text-gray-500 dark:text-gray-400",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          className={cn(
            "absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900",
            dropdownWidthClassName
          )}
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
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-300 focus:ring-1 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-gray-600 dark:focus:ring-gray-600"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto py-1">
            {filtered.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors",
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
              <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                No results
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

