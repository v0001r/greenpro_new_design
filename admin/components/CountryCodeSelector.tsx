"use client";

import {
  useState,
  useRef,
  useEffect,
  useMemo,
  useLayoutEffect,
  useCallback,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { countries, type Country } from "@/utils/countries";
import Flag from "react-flagkit";
import { CountryCode } from "libphonenumber-js";

interface CountryCodeSelectorProps {
  value: string;
  onChange: (dialCode: string) => void;
  className?: string;
  buttonClassName?: string;
  dropdownClassName?: string;
  disabled?: boolean;
}

const DROPDOWN_WIDTH = 320;
const DROPDOWN_MAX_H = 256;
const GAP = 4;

export function CountryCodeSelector({
  value,
  onChange,
  className = "",
  buttonClassName = "",
  dropdownClassName = "",
  disabled = false,
}: CountryCodeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const selectedCountry = useMemo<Country | null>(() => {
    if (!value) return null;
    return countries.find((c) => c.dialCode === value) || null;
  }, [value]);

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});

  const filteredCountries = countries.filter(
    (country) =>
      country.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      country.dialCode.includes(searchTerm) ||
      country.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const updateMenuPosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;

    const buttonRect = btn.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const spaceBelow = viewportHeight - buttonRect.bottom;
    const spaceAbove = buttonRect.top;
    const placeAbove = spaceBelow < DROPDOWN_MAX_H && spaceAbove > spaceBelow;

    let left = buttonRect.left;
    const spaceOnRight = viewportWidth - buttonRect.left;
    const spaceOnLeft = buttonRect.right;
    if (spaceOnRight < DROPDOWN_WIDTH && spaceOnLeft >= DROPDOWN_WIDTH) {
      left = buttonRect.right - DROPDOWN_WIDTH;
    }
    left = Math.max(GAP, Math.min(left, viewportWidth - DROPDOWN_WIDTH - GAP));

    if (placeAbove) {
      const top = Math.max(GAP, buttonRect.top - DROPDOWN_MAX_H - GAP);
      setMenuStyle({
        position: "fixed",
        left,
        top,
        width: DROPDOWN_WIDTH,
        maxHeight: Math.min(DROPDOWN_MAX_H, buttonRect.top - GAP - top),
        zIndex: 9999,
      });
    } else {
      const top = buttonRect.bottom + GAP;
      const maxH = Math.max(120, viewportHeight - top - GAP);
      setMenuStyle({
        position: "fixed",
        left,
        top,
        width: DROPDOWN_WIDTH,
        maxHeight: Math.min(DROPDOWN_MAX_H, maxH),
        zIndex: 9999,
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();
  }, [isOpen, searchTerm, updateMenuPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = () => updateMenuPosition();
    window.addEventListener("resize", handler);
    window.addEventListener("scroll", handler, true);
    return () => {
      window.removeEventListener("resize", handler);
      window.removeEventListener("scroll", handler, true);
    };
  }, [isOpen, updateMenuPosition]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const t = event.target as Node;
      if (rootRef.current?.contains(t)) return;
      if (panelRef.current?.contains(t)) return;
      setIsOpen(false);
      setSearchTerm("");
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleCountrySelect = (country: Country) => {
    onChange(country.dialCode);
    setIsOpen(false);
    setSearchTerm("");
  };

  const dropdownPanel =
    isOpen && typeof document !== "undefined" ? (
      <div
        ref={panelRef}
        className={`overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900 ${dropdownClassName}`.trim()}
        style={menuStyle}
      >
        <div className="border-b border-gray-200 p-3 dark:border-gray-700">
          <input
            type="text"
            placeholder="Search countries..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm outline-none transition-colors focus:border-[#28a745] dark:border-gray-600 dark:bg-gray-950 dark:text-gray-100"
            autoFocus
          />
        </div>

        <div className="max-h-48 overflow-y-auto">
          {filteredCountries.length > 0 ? (
            filteredCountries.map((country) => (
              <button
                key={`${country.code}-${country.dialCode}`}
                type="button"
                onClick={() => handleCountrySelect(country)}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-[#f2f9f4] dark:hover:bg-gray-800 ${
                  selectedCountry?.code === country.code
                    ? "bg-[#e9f7ee] text-[#28a745] dark:bg-emerald-950/40"
                    : "text-gray-700 dark:text-gray-200"
                }`}
              >
                <Flag country={country.code as CountryCode} size={28} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{country.name}</div>
                  <div className="text-xs text-gray-500">{country.code}</div>
                </div>
                <span className="shrink-0 text-sm font-medium text-gray-600 dark:text-gray-400">
                  {country.dialCode}
                </span>
              </button>
            ))
          ) : (
            <div className="px-4 py-3 text-center text-gray-500">No countries found</div>
          )}
        </div>
      </div>
    ) : null;

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setIsOpen((o) => !o);
        }}
        className={`flex h-10 w-[118px] shrink-0 items-center justify-center rounded-l-lg border border-r-0 border-gray-200 bg-white transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 ${buttonClassName}`.trim()}
      >
        <div className="flex items-center gap-1.5 px-2">
          {selectedCountry ? (
            <>
              <Flag country={selectedCountry.code as CountryCode} size={22} />
              <span className="text-sm text-gray-900 dark:text-gray-100">
                {selectedCountry.dialCode}
              </span>
            </>
          ) : (
            <span className="text-sm text-gray-500">Code</span>
          )}
          <svg
            width="8"
            height="6"
            viewBox="0 0 8 6"
            fill="none"
            className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          >
            <path
              d="M1 1.5L4 4.5L7 1.5"
              stroke="#666"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </button>

      {dropdownPanel && createPortal(dropdownPanel, document.body)}
    </div>
  );
}
