"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import { cn } from "@/lib/cn";

export type FormSelectOption = {
  value: string;
  label: string;
};

const labelClassName =
  "block text-sm font-medium uppercase tracking-wide text-gray-500 dark:text-white";

const triggerClassName =
  "flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-base text-gray-800 outline-none transition-colors focus:border-gray-300 focus:ring-1 focus:ring-gray-300 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:focus:border-gray-600 dark:focus:ring-gray-600";

type FormSelectProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FormSelectOption[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  error?: string;
  className?: string;
};

export function FormSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder = "Select",
  searchable = false,
  searchPlaceholder = "Search...",
  error,
  className,
}: FormSelectProps) {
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
    options.find((o) => o.value === value)?.label ?? placeholder;

  const filtered = useMemo(() => {
    if (!searchable) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) =>
      o.label.toLowerCase().includes(q)
    );
  }, [options, searchable, query]);

  return (
    <div className={cn("space-y-2", className)} ref={ref}>
      <label
        htmlFor={id}
        className={labelClassName}
        onClick={() => ref.current?.querySelector("button")?.focus()}
      >
        {label}
      </label>
      <div className="relative">
        <button
          id={id}
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            triggerClassName,
            error && "border-red-500 focus:border-red-500 focus:ring-red-500 dark:border-red-500"
          )}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={label}
        >
          <span
            className={cn(
              "min-w-0 truncate text-left",
              !value && "text-gray-400 dark:text-gray-500"
            )}
          >
            {selectedLabel}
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
            className="absolute left-0 top-full z-50 mt-2 w-full min-w-[200px] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900"
            role="listbox"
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

            <div className="h-[200px] overflow-y-auto overflow-x-hidden py-1">
              {filtered.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={active}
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
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
