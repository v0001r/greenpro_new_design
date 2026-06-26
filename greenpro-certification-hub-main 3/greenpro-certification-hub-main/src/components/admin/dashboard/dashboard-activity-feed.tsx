import { recentActivity } from "./dashboard-data";
import { DashboardChartCard } from "./dashboard-chart-card";
import { cn } from "@/lib/utils";

export function DashboardActivityFeed() {
  return (
    <DashboardChartCard title="Recent activity" subtitle="Latest updates across the platform">
      <ul className="space-y-1">
        {recentActivity.map((item, i) => (
          <li
            key={i}
            className="flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors duration-150 hover:bg-[#F2F2F7]"
          >
            <div
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                item.iconBg
              )}
            >
              <item.icon className={cn("h-4 w-4", item.iconColor)} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] leading-snug text-[#1C1C1E]">{item.text}</p>
              <p className="mt-0.5 text-[12px] text-[#8E8E93]">{item.time}</p>
            </div>
          </li>
        ))}
      </ul>
    </DashboardChartCard>
  );
}
