import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface CategoryStatusSwitchProps {
  checked: boolean;
  onCheckedChange: () => void;
  className?: string;
}

/** ON = green, OFF = red — iOS-style track with centered thumb */
export function CategoryStatusSwitch({ checked, onCheckedChange, className }: CategoryStatusSwitchProps) {
  return (
    <div className={cn("inline-flex items-center pressable", className)}>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        className={cn(
          "data-[state=checked]:bg-[#15803D] data-[state=unchecked]:bg-[#FF3B30]",
          "focus-visible:ring-[#15803D]/30"
        )}
      />
    </div>
  );
}
