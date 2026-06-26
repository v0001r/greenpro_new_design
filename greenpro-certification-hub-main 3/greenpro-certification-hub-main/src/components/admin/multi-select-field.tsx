import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface MultiSelectFieldProps {
  label: string;
  required?: boolean;
  placeholder: string;
  options: readonly string[] | { id: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
  className?: string;
}

function normalizeOptions(options: MultiSelectFieldProps["options"]) {
  if (options.length === 0) return [];
  if (typeof options[0] === "string") {
    return (options as string[]).map((o) => ({ id: o, label: o }));
  }
  return options as { id: string; label: string }[];
}

export function MultiSelectField({
  label,
  required,
  placeholder,
  options,
  value,
  onChange,
  className,
}: MultiSelectFieldProps) {
  const items = normalizeOptions(options);
  const selectedLabels = items.filter((o) => value.includes(o.id)).map((o) => o.label);
  const display =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length <= 2
        ? selectedLabels.join(", ")
        : `${selectedLabels.length} selected`;

  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  };

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-[13px] font-medium text-[#1C1C1E]">
        {label}
        {required && <span className="text-[#FF3B30]"> *</span>}
      </Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            className={cn(
              "h-10 w-full justify-between rounded-xl border border-black/[0.08] bg-white px-3 text-left text-[15px] font-normal shadow-none hover:bg-[#FAFAFA]",
              selectedLabels.length === 0 && "text-[#8E8E93]"
            )}
          >
            <span className="truncate">{display}</span>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 text-[#8E8E93]" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] rounded-xl border-black/[0.06] p-2 shadow-lg"
        >
          <div className="max-h-48 space-y-1 overflow-y-auto">
            {items.map((opt) => (
              <label
                key={opt.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-[#F2F2F7]"
              >
                <Checkbox
                  checked={value.includes(opt.id)}
                  onCheckedChange={() => toggle(opt.id)}
                />
                <span className="text-[14px] text-[#1C1C1E]">{opt.label}</span>
              </label>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
