import { Switch } from "@/components/ui/Switch";
import { cn } from "@/lib/cn";

type CategoryStatusSwitchProps = {
  checked: boolean;
  onCheckedChange: () => void;
  className?: string;
  size?: "xs" | "sm" | "md";
  disabled?: boolean;
};

export function CategoryStatusSwitch({
  checked,
  onCheckedChange,
  className,
  size = "sm",
  disabled = false,
}: CategoryStatusSwitchProps) {
  return (
    <div className={cn("inline-flex items-center", className)}>
      <Switch
        size={size}
        checked={checked}
        onClick={onCheckedChange}
        disabled={disabled}
        className={disabled ? "cursor-not-allowed opacity-50" : undefined}
      />
    </div>
  );
}
