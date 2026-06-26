import { Switch } from "@/components/ui/Switch";
import { cn } from "@/lib/cn";

type CategoryStatusSwitchProps = {
  checked: boolean;
  onCheckedChange: () => void;
  className?: string;
  size?: "xs" | "sm" | "md";
};

/** ON = green, OFF = red — matches greenpro-certification-hub category tables */
export function CategoryStatusSwitch({
  checked,
  onCheckedChange,
  className,
  size = "sm",
}: CategoryStatusSwitchProps) {
  return (
    <div className={cn("inline-flex items-center", className)}>
      <Switch
        size={size}
        checked={checked}
        onClick={onCheckedChange}
      />
    </div>
  );
}
