import { Link } from "@/components/Link";
import { ArrowRight, Award, Factory, TrendingUp } from "lucide-react";
import { portalIos } from "@/lib/portal-ui-classes";
import { cn } from "@/lib/utils";
import { motionClass } from "@/lib/motion-presets";
import { dashboardInsights, manufacturerStats } from "./dashboard-metrics";

export function DashboardInsights() {
  return (
    <div className={cn(motionClass.fadeIn, portalIos.card, "flex flex-col p-5")}>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-[15px] font-semibold text-[#1C1C1E]">Key insights</h3>
          <p className={cn(portalIos.footnote, "mt-0.5")}>Health indicators for your platform</p>
        </div>
        <TrendingUp className="h-5 w-5 text-[#15803D]" />
      </div>

      <div className="space-y-4">
        {dashboardInsights.map((item) => (
          <Link
            key={item.label}
            to={item.href}
            className="group block rounded-[14px] bg-[#F2F2F7] p-3.5 transition-colors duration-150 hover:bg-[#E5E5EA]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#8E8E93]">{item.label}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#C7C7CC] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#8E8E93]" />
            </div>
            <p className="mt-1 text-[22px] font-semibold tracking-tight text-[#1C1C1E]">{item.value}</p>
            <p className="text-[12px] text-[#8E8E93]">{item.detail}</p>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${item.progress}%`, backgroundColor: item.color }}
              />
            </div>
          </Link>
        ))}
      </div>

      <Link
        to="/admin/manufacturers?tab=unverified"
        className="mt-4 flex items-center gap-3 rounded-[14px] border border-dashed border-[#15803D]/30 bg-[#DCFCE7]/40 p-3 transition-colors hover:bg-[#DCFCE7]/70"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white">
          <Factory className="h-5 w-5 text-[#15803D]" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-[#166534]">
            {manufacturerStats.unverified} unverified manufacturers
          </p>
          <p className="text-[12px] text-[#15803D]/80">Review pending registrations</p>
        </div>
        <Award className="h-5 w-5 shrink-0 text-[#15803D]" />
      </Link>
    </div>
  );
}
