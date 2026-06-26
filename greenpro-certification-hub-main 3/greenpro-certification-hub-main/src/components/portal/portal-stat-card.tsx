import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { motionClass } from "@/lib/motion-presets";
import { portalIos } from "@/lib/portal-ui-classes";

export interface PortalStatCardProps {
  label: string;
  value: string | number;
  change?: string;
  changePositive?: boolean;
  icon: LucideIcon;
  iconWrapperClassName: string;
  iconClassName: string;
  /** @deprecated Stagger removed for performance — kept for API compatibility */
  index?: number;
}

export function PortalStatCard({
  label,
  value,
  change,
  changePositive = true,
  icon: Icon,
  iconWrapperClassName,
  iconClassName,
}: PortalStatCardProps) {
  return (
    <div
      className={cn(
        motionClass.fadeIn,
        "rounded-[18px] bg-white p-4 ring-1 ring-black/[0.04]",
        "shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 hover:bg-[#FAFAFA]"
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]",
            iconWrapperClassName
          )}
        >
          <Icon className={cn("h-[18px] w-[18px]", iconClassName)} />
        </div>
        <div className="min-w-0 flex-1">
          <p className={portalIos.statLabel}>{label}</p>
          <p className="mt-0.5 text-[26px] font-semibold tracking-tight text-[#1C1C1E] leading-none tabular-nums">
            {value}
          </p>
          {change && (
            <p
              className={cn(
                "mt-1 text-[12px] font-medium",
                changePositive ? "text-[#15803D]" : "text-[#FF3B30]"
              )}
            >
              {change}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
