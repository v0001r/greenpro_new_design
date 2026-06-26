"use client";

import { useState, useRef, useEffect } from "react";
import { countries, type Country } from "@/utils/countries";
import Flag from "react-flagkit";
import { CountryCode } from "libphonenumber-js";

interface CountryCodeSelectorProps {
  value: string;
  /** ISO country code (e.g. CA, US) — required to distinguish +1 NANP countries */
  countryIso?: string;
  onChange: (dialCode: string, countryIso: string) => void;
  className?: string;
  /** Optional class for the trigger button (e.g. border-0 when inside a unified input group) */
  buttonClassName?: string;
  /** Optional class for the dropdown panel (e.g. z-index when inside a modal) */
  dropdownClassName?: string;
  /** When true, the trigger cannot open the list (e.g. during async submit). */
  disabled?: boolean;
}

export function CountryCodeSelector({
  value,
  countryIso,
  onChange,
  className = "",
  buttonClassName = "",
  dropdownClassName = "z-50",
  disabled = false,
}: CountryCodeSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const selectedCountry =
    (countryIso
      ? countries.find((c) => c.code === countryIso)
      : value
        ? countries.find((c) => c.dialCode === value)
        : null) ?? null;
  const [dropdownPosition, setDropdownPosition] = useState<"below" | "above">(
    "below"
  );
  const [dropdownAlign, setDropdownAlign] = useState<"left" | "right">("left");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Filter countries based on search term
  const filteredCountries = countries.filter(
    (country) =>
      country.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      country.dialCode.includes(searchTerm) ||
      country.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handle country selection
  const handleCountrySelect = (country: Country) => {
    onChange(country.dialCode, country.code);
    setIsOpen(false);
    setSearchTerm("");
  };

  // Calculate dropdown position based on viewport
  const calculateDropdownPosition = () => {
    if (buttonRef.current) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      const dropdownHeight = 300; // Approximate dropdown height
      const dropdownWidth = 320; // Matches `w-80` on the dropdown panel
      const spaceBelow = viewportHeight - buttonRect.bottom;
      const spaceAbove = buttonRect.top;

      if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
        setDropdownPosition("above");
      } else {
        setDropdownPosition("below");
      }

      // Default the panel to the left edge of the trigger; only flip it
      // to right-align when that would clip past the viewport's right
      // edge AND there is enough room on the left side instead.
      const spaceOnRight = viewportWidth - buttonRect.left;
      const spaceOnLeft = buttonRect.right;
      if (spaceOnRight < dropdownWidth && spaceOnLeft >= dropdownWidth) {
        setDropdownAlign("right");
      } else {
        setDropdownAlign("left");
      }
    }
  };

  useEffect(() => {
    if (disabled) {
      setIsOpen(false);
      setSearchTerm("");
    }
  }, [disabled]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Calculate position when dropdown opens
  useEffect(() => {
    if (isOpen && !disabled) {
      calculateDropdownPosition();
    }
  }, [isOpen, disabled]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (isOpen && !disabled) {
        calculateDropdownPosition();
      }
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen, disabled]);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Selected Country Display */}
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          calculateDropdownPosition();
          setIsOpen(!isOpen);
        }}
        className={`w-[104px] h-8 border border-gray-300 rounded-sm flex items-center justify-center bg-white transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${buttonClassName}`.trim()}
        style={{
          fontFamily: "DM Sans",
          fontSize: "14px",
          fontWeight: "400",
          lineHeight: "16px",
          letterSpacing: "0px",
        }}
      >
        <div className="flex items-center gap-2 px-3">
          {selectedCountry ? (
            <>
              {/* <span className="text-sm">{selectedCountry.flag}</span> */}
              <Flag country={selectedCountry.code as CountryCode} size={26} />
              <span className="text-[14px] font-['DM_Sans'] text-[#18181E] leading-none">
                {selectedCountry.dialCode}
              </span>
            </>
          ) : (
            <span className="text-[14px] font-['DM_Sans'] text-[#999]">
              Code
            </span>
          )}
          <svg
            width="8"
            height="6"
            viewBox="0 0 8 6"
            fill="none"
            className={`transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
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

      {/* Dropdown */}
      {isOpen && (
        <div
          className={`absolute w-80 bg-white border border-gray-300 rounded-sm shadow-lg max-h-64 overflow-hidden ${dropdownAlign === "right" ? "right-0" : "left-0"
          } ${
            dropdownPosition === "above" ? "bottom-full mb-1" : "top-full mt-1"
          } ${dropdownClassName}`.trim()}
        >
          {/* Search Input */}
          <div className="p-3 border-b border-gray-200">
            <input
              type="text"
              placeholder="Search countries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-sm outline-none focus:border-[#15803D] transition-colors duration-200"
              style={{
                fontFamily: "DM Sans",
                fontSize: "14px",
                fontWeight: "400",
                lineHeight: "16px",
                letterSpacing: "0px",
              }}
              autoFocus
            />
          </div>

          {/* Countries List */}
          <div className="custom-select-scrollbar max-h-48 overflow-y-auto">
            {filteredCountries.length > 0 ? (
              filteredCountries.map((country) => (
                <button
                  key={`${country.code}-${country.dialCode}`}
                  type="button"
                  onClick={() => handleCountrySelect(country)}
                  className={`w-full px-4 py-3 text-left hover:bg-[#f2f9f4] transition-colors duration-200 flex items-center gap-3 ${
                    selectedCountry?.code === country.code
                      ? "bg-[#e9f7ee] text-[#15803D]"
                      : "text-gray-700"
                  }`}
                  style={{
                    fontFamily: "DM Sans",
                    fontSize: "14px",
                    fontWeight: "400",
                    lineHeight: "16px",
                    letterSpacing: "0px",
                  }}
                >
                  {/* <span className="text-sm">{country.flag}</span> */}
                  <Flag country={country.code as CountryCode} size={32} />
                  <div className="flex-1">
                    <div className="font-medium">{country.name}</div>
                    <div className="text-xs text-gray-500">{country.code}</div>
                  </div>
                  <span className="text-sm font-medium text-gray-600">
                    {country.dialCode}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-4 py-3 text-gray-500 text-center">
                No countries found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

