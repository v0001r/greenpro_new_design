'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { VENDOR_FIELD_ERROR_TEXT_SM } from '@/lib/vendorFieldErrorTextClass';

export type SingleSelectOption = {
  value: string;
  label: string;
};

type ListScroll = 'short' | 'medium' | 'tall';

export type SingleSelectDropdownProps = {
  label?: string;
  labelClassName?: string;
  required?: boolean;
  /** Visual density. `sm` matches filter dropdown sizing. */
  size?: 'md' | 'sm';
  className?: string;
  dropdownMinWidth?: string;
  value?: string;
  onChange: (value: string) => void;
  options: SingleSelectOption[];
  searchable?: boolean;
  searchPlaceholder?: string;
  listScroll?: ListScroll;
  errorMessage?: string;
  disabled?: boolean;
  placeholder?: string;
  /** `viewport` portals the menu so it is not clipped by overflow-hidden parents. */
  dropdownPosition?: 'default' | 'viewport';
};

const MENU_GAP = 4;

function listMaxHeight(listScroll: ListScroll | undefined) {
  if (listScroll === 'tall') return 'max-h-80';
  if (listScroll === 'medium') return 'max-h-60';
  return 'max-h-44';
}

export default function SingleSelectDropdown({
  label,
  labelClassName,
  required,
  size = 'md',
  className,
  dropdownMinWidth = '',
  value,
  onChange,
  options,
  searchable,
  searchPlaceholder = 'Search by name',
  listScroll = 'short',
  errorMessage,
  disabled,
  placeholder = 'Select an option',
  dropdownPosition = 'viewport',
}: SingleSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [openUpward, setOpenUpward] = useState(false);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const useViewportPortal = dropdownPosition === 'viewport';

  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, search]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      if (ref.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
      setSearch('');
    }
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  useEffect(() => {
    if (open && searchable) {
      queueMicrotask(() => inputRef.current?.focus());
    }
  }, [open, searchable]);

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
        position: 'fixed',
        left: triggerRect.left,
        top: Math.max(MENU_GAP, triggerRect.top - menuHeight - MENU_GAP),
        width: triggerRect.width,
        zIndex: 10050,
      });
    } else {
      setMenuStyle({
        position: 'fixed',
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
  }, [open, useViewportPortal, updateViewportMenuPosition, filtered.length, search]);

  useEffect(() => {
    if (!open || !useViewportPortal) {
      if (!useViewportPortal) setOpenUpward(false);
      return;
    }

    const recalc = () => updateViewportMenuPosition();
    window.addEventListener('resize', recalc);
    window.addEventListener('scroll', recalc, true);
    return () => {
      window.removeEventListener('resize', recalc);
      window.removeEventListener('scroll', recalc, true);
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
    window.addEventListener('resize', recalcDirection);
    window.addEventListener('scroll', recalcDirection, true);
    return () => {
      window.removeEventListener('resize', recalcDirection);
      window.removeEventListener('scroll', recalcDirection, true);
    };
  }, [open, useViewportPortal, filtered.length]);

  const menuPanel =
    open && !disabled ? (
      <div
        ref={menuRef}
        className={cn(
          'overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg',
          useViewportPortal ? 'fixed' : 'absolute z-50 w-full',
          !useViewportPortal && (openUpward ? 'bottom-full mb-1' : 'top-full mt-1'),
          dropdownMinWidth
        )}
        style={useViewportPortal ? menuStyle : undefined}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {searchable ? (
          <div className="border-b border-gray-200 p-2">
            <input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-300 focus:ring-1 focus:ring-gray-300"
            />
          </div>
        ) : null}

        <div className={cn('overflow-y-auto', listMaxHeight(listScroll))}>
          {filtered.length === 0 ? (
            <div className="px-4 py-3 text-center text-sm text-gray-500">No options found</div>
          ) : (
            filtered.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setSearch('');
                  }}
                  className={cn(
                    'flex w-full items-center justify-between px-4 py-2 text-left transition-colors hover:bg-gray-50',
                    isSelected ? 'bg-primary-50 text-primary-700' : 'text-gray-900'
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected ? <Check size={16} className="text-primary-600" /> : null}
                </button>
              );
            })
          )}
        </div>
      </div>
    ) : null;

  return (
    <div className={cn('relative', className)}>
      {label ? (
        <label
          className={cn(
            size === 'sm'
              ? 'mb-1 block text-[12px] font-medium normal-case tracking-wide text-slate-600'
              : 'mb-2 block text-sm font-medium text-gray-700',
            labelClassName
          )}
        >
          {label}
          {required ? <span className="ml-1 text-red-500">*</span> : null}
        </label>
      ) : null}

      <div ref={ref} className={cn('relative', dropdownMinWidth)}>
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            setOpen((v) => !v);
          }}
          className={cn(
            size === 'sm'
              ? 'flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border bg-white px-3 text-sm text-gray-800 outline-none transition-colors focus:border-gray-300 focus:ring-1 focus:ring-gray-300'
              : 'flex w-full min-w-0 items-center justify-between rounded-lg border bg-white px-4 py-3 text-base text-gray-800 outline-none transition-colors focus:border-gray-300 focus:ring-1 focus:ring-gray-300',
            errorMessage ? 'border-red-300 focus:border-red-400 focus:ring-red-200' : 'border-gray-200',
            disabled && 'cursor-not-allowed bg-gray-50 opacity-60'
          )}
          aria-expanded={open}
        >
          <span className={selected ? 'text-gray-800' : 'text-gray-400'}>
            {selected?.label || placeholder}
          </span>
          <ChevronDown
            size={18}
            className={cn('text-gray-400 transition-transform', open && 'rotate-180')}
          />
        </button>

        {useViewportPortal && typeof document !== 'undefined'
          ? menuPanel && createPortal(menuPanel, document.body)
          : menuPanel}
      </div>

      {errorMessage ? <p className={VENDOR_FIELD_ERROR_TEXT_SM}>{errorMessage}</p> : null}
    </div>
  );
}
