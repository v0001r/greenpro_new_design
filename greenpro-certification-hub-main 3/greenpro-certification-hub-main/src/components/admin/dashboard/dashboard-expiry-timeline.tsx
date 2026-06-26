import { cn } from "@/lib/utils";
import { dashboardUi } from "./dashboard-ui";

export function DashboardExpiryTimeline() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-[16px] border border-[#15803D]/15 bg-[#F0FDF4] p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#15803D] text-[12px] font-bold text-white shadow-sm">
            1
          </span>
          <span className="text-[14px] font-semibold text-[#15803D]">Jan – Jun registration</span>
        </div>
        <div className="space-y-2">
          <div className="h-2.5 overflow-hidden rounded-full bg-[#DCFCE7]">
            <div className="h-full w-[45%] rounded-full bg-gradient-to-r from-[#15803D] to-[#22C55E]" />
          </div>
          <p className="text-[12px] font-medium text-[#374151]">Expires December of the next year</p>
        </div>
      </div>
      <div className="rounded-[16px] border border-[#007AFF]/15 bg-[#EFF6FF] p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#007AFF] text-[12px] font-bold text-white shadow-sm">
            2
          </span>
          <span className="text-[14px] font-semibold text-[#007AFF]">Jul – Dec registration</span>
        </div>
        <div className="space-y-2">
          <div className="h-2.5 overflow-hidden rounded-full bg-[#DBEAFE]">
            <div className="h-full w-[70%] rounded-full bg-gradient-to-r from-[#007AFF] to-[#60A5FA]" />
          </div>
          <p className="text-[12px] font-medium text-[#374151]">Expires December of the year after next</p>
        </div>
      </div>
    </div>
  );
}

export function DashboardChartBlock({
  title,
  children,
  className,
  variant = "default",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "accent";
}) {
  return (
    <div
      className={cn(
        dashboardUi.chartBlock,
        variant === "accent" && "border-[#15803D]/10 bg-gradient-to-br from-[#F0FDF4]/50 to-white",
        className
      )}
    >
      <p className={cn(dashboardUi.chartBlockTitle, "mb-4")}>{title}</p>
      {children}
    </div>
  );
}
