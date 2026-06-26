'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export type MultiSelectOption = { value: string; label: string };

type Props = {
  label: string;
  placeholder: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  searchPlaceholder?: string;
  labelClassName?: string;
};

export default function MultiSelectDropdown({
  label,
  placeholder,
  options,
  value,
  onChange,
  searchPlaceholder = 'Search by category',
  labelClassName,
}: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const selectedLabels = useMemo(() => {
    const map = new Map(options.map((o) => [o.value, o.label]));
    return value.map((v) => map.get(v)).filter(Boolean) as string[];
  }, [options, value]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return options;
    return options.filter((o) => o.label.toLowerCase().includes(s));
  }, [options, q]);

  const allValues = useMemo(() => options.map((o) => o.value), [options]);
  const allSelected = value.length > 0 && value.length === allValues.length;

  const toggle = (v: string) => {
    if (value.includes(v)) onChange(value.filter((x) => x !== v));
    else onChange([...value, v]);
  };

  return (
    <div ref={ref} className="w-full relative">
      <label
        className={cn(
          'mb-1 block text-[12px] font-medium normal-case tracking-wide text-slate-600',
          labelClassName
        )}
      >
        {label}
      </label>

      <button
        type="button"
        onClick={() => setOpen((x) => !x)}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800',
          'outline-none transition-colors focus:border-gray-300 focus:ring-1 focus:ring-gray-300'
        )}
      >
        <span className="min-w-0 flex items-center gap-2">
          <span className={cn('truncate', selectedLabels.length ? 'text-gray-800' : 'text-gray-500')}>
            {placeholder}
          </span>
          {selectedLabels.length > 0 ? (
            <span className="shrink-0 inline-flex items-center justify-center rounded-full bg-[#15803D]/10 text-[#15803D] px-2 py-0.5 text-xs font-semibold">
              {selectedLabels.length}
            </span>
          ) : null}
        </span>
        <ChevronDown className={cn('h-5 w-5 text-gray-400 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
          <div className="p-3 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-700 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-300 focus:ring-1 focus:ring-gray-300"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto">
            <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-gray-50">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => onChange(allSelected ? [] : allValues)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 accent-[#15803D]"
              />
              <span className="min-w-0 flex-1 whitespace-normal break-words text-sm leading-snug text-gray-700">
                Select All
              </span>
            </label>

            {filtered.map((o) => (
              <label
                key={o.value}
                className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  checked={value.includes(o.value)}
                  onChange={() => toggle(o.value)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 accent-[#15803D]"
                />
                <span className="min-w-0 flex-1 whitespace-normal break-words text-sm leading-snug text-gray-700">
                  {o.label}
                </span>
              </label>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onChange([])}
            className="w-full border-t border-gray-200 px-4 py-3 text-left text-sm font-medium text-[#15803D] hover:bg-gray-50"
          >
            Clear Selection
          </button>
        </div>
      )}
    </div>
  );
}

