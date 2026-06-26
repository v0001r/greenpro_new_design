import { useCallback, useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { portalIos } from "@/lib/portal-ui-classes";

interface PortalSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  /** Collapsed width in px — icon-only pill (expandable mode only) */
  collapsedWidth?: number;
  /** Expand on focus; false = always full search field (recommended for listings) */
  expandable?: boolean;
}

/** Listing search — prominent white field by default; optional collapsible mode */
export function PortalSearchInput({
  value,
  onChange,
  placeholder = "Search...",
  className,
  collapsedWidth = 40,
  expandable = false,
}: PortalSearchInputProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState(false);

  const isOpen = !expandable || expanded || value.length > 0;

  const collapse = useCallback(() => {
    if (!value.length) {
      setExpanded(false);
      inputRef.current?.blur();
    }
  }, [value]);

  useEffect(() => {
    if (!expandable) return;

    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current?.contains(event.target as Node)) return;
      collapse();
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [collapse, expandable]);

  const openSearch = () => {
    if (!expandable) return;
    setExpanded(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  if (!expandable) {
    return (
      <div className={cn("relative min-w-[12rem] flex-1 sm:max-w-xs", className)} role="search">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#15803D]"
          aria-hidden
        />
        <Input
          ref={inputRef}
          type="search"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={placeholder}
          className={portalIos.searchField}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="search"
      style={{
        width: isOpen ? undefined : collapsedWidth,
        maxWidth: isOpen ? "min(100%, 20rem)" : collapsedWidth,
      }}
      className={cn(
        "portal-search-expand relative flex h-10 shrink-0 items-center overflow-hidden rounded-xl border border-black/[0.1] bg-white",
        "transition-[width,max-width,box-shadow] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]",
        isOpen
          ? "w-full flex-1 cursor-text shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          : "cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#15803D]/30",
        className
      )}
      onClick={() => {
        if (!isOpen) openSearch();
      }}
    >
      <Search
        className={cn(
          "pointer-events-none absolute top-1/2 z-10 h-4 w-4 text-[#15803D] transition-[left,transform] duration-300",
          isOpen ? "left-3 -translate-y-1/2" : "left-1/2 -translate-x-1/2 -translate-y-1/2"
        )}
        aria-hidden
      />
      <Input
        ref={inputRef}
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setExpanded(true)}
        tabIndex={isOpen ? 0 : -1}
        aria-label={placeholder}
        className={cn(
          "h-10 min-w-0 border-0 bg-transparent pl-9 pr-3 text-[15px] text-[#1C1C1E] shadow-none placeholder:text-[#8E8E93]",
          "transition-[opacity,width] duration-300 focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0",
          isOpen ? "w-full opacity-100" : "w-0 opacity-0 pointer-events-none p-0"
        )}
      />
    </div>
  );
}
