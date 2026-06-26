"use client";

import { Link } from "@/components/Link";
import { ArrowRight, Package } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Button } from "@/components/ui/button";
import { dashboardUi } from "./dashboard-ui";
import { chartTooltipStyle } from "./chart-theme";
import { cn } from "@/lib/utils";

interface DashboardHeroProps {
  totalProducts: number;
  donutData: { name: string; value: number; color: string }[];
}

export function DashboardHero({ totalProducts, donutData }: DashboardHeroProps) {
  return (
    <div id="overview" className={cn(dashboardUi.hero, "scroll-mt-6")}>
      <div className={dashboardUi.heroPattern} aria-hidden />
      <div className="relative grid gap-6 p-6 md:grid-cols-2 md:items-center md:p-8">
        <div>
          <p className="text-[14px] font-medium text-white/80">Welcome back</p>
          <h2 className="mt-1 text-[26px] font-bold tracking-tight md:text-[30px]">
            GreenPro Dashboard
          </h2>
          <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-white/75">
            Analytics for certifications, manufacturers, and revenue — all in one place.
          </p>
          <div className="mt-6 flex items-end gap-3">
            <Package className="mb-1 h-8 w-8 text-white/60" />
            <div>
              <p className="text-[36px] font-bold leading-none tracking-tight md:text-[42px]">
                {totalProducts.toLocaleString()}
              </p>
              <p className="mt-1 text-[13px] text-white/70">Total products registered</p>
            </div>
          </div>
          <Button
            asChild
            className="mt-6 h-10 rounded-xl bg-white px-5 text-[14px] font-semibold text-[#15803D] shadow-lg hover:bg-white/95"
          >
            <Link to="/admin/products?tab=uncertified">
              View un-certified products
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="rounded-[20px] bg-white/10 p-4 backdrop-blur-sm ring-1 ring-white/20">
          <p className="mb-2 text-center text-[12px] font-medium uppercase tracking-wider text-white/70">
            Status breakdown
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={donutData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                dataKey="value"
                paddingAngle={2}
                strokeWidth={0}
              >
                {donutData.map((e, i) => (
                  <Cell key={i} fill={e.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={chartTooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1">
            {donutData.map((d) => (
              <span key={d.name} className="flex items-center gap-1.5 text-[11px] text-white/80">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
