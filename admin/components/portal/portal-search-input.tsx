import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { portalIos } from "@/lib/portalUiClasses";

type PortalSearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
};

export function PortalSearchInput({
  value,
  onChange,
  placeholder = "Search...",
  className,
}: PortalSearchInputProps) {
  return (
    <div className={cn("relative min-w-[12rem] flex-1", className)} role="search">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#15803D]"
        aria-hidden
      />
      <Input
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
