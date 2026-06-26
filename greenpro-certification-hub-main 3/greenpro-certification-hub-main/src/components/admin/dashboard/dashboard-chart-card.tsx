import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { portalIos } from "@/lib/portal-ui-classes";
import { motionClass } from "@/lib/motion-presets";

interface DashboardChartCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  filters?: React.ReactNode;
  className?: string;
  /** Taller chart area */
  tall?: boolean;
}

export function DashboardChartCard({
  title,
  subtitle,
  children,
  filters,
  className,
  tall,
}: DashboardChartCardProps) {
  return (
    <div
      className={cn(
        motionClass.fadeIn,
        portalIos.card,
        "flex flex-col p-5 transition-shadow duration-200 hover:shadow-[0_2px_12px_rgba(0,0,0,0.06)]",
        className
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="text-[15px] font-semibold text-[#1C1C1E]">{title}</h3>
            <button
              type="button"
              className="rounded-full p-0.5 text-[#C7C7CC] transition-colors hover:text-[#8E8E93]"
              aria-label={`About ${title}`}
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>
          {subtitle && <p className={cn(portalIos.footnote, "mt-1 leading-snug")}>{subtitle}</p>}
        </div>
        {filters && <div className="flex shrink-0 items-center gap-2">{filters}</div>}
      </div>
      <div className={cn("min-h-0 flex-1", tall ? "min-h-[260px]" : "min-h-[200px]")}>{children}</div>
    </div>
  );
}

export function ChartLegend({ items }: { items: { name: string; color: string; value?: string }[] }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
      {items.map((item) => (
        <div key={item.name} className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
          <span className="text-[12px] text-[#8E8E93]">
            {item.name}
            {item.value != null && <span className="ml-1 font-medium text-[#1C1C1E]">{item.value}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

export function DashboardSelect({
  options,
  value,
  onChange,
  className,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-8 rounded-lg border border-black/[0.08] bg-white px-2.5 text-[13px] font-medium text-[#1C1C1E] shadow-sm",
        "transition-colors duration-150 hover:border-[#15803D]/25 focus:outline-none focus:ring-2 focus:ring-[#15803D]/20",
        className
      )}
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}
