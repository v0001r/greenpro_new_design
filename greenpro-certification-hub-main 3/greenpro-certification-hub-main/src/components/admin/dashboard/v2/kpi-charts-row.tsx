"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "./chart-frame";
import { ChartShell } from "./chart-shell";
import { CHART, chartAxisTick, chartTooltipStyle } from "@/components/admin/dashboard/chart-theme";
import { useDashboardData } from "./dashboard-data-provider";
import { equalHeightGrid3Class } from "./dashboard-layout";
import { chartHoverProps } from "./interactive-card";

const MINI_H = 220;

export function KpiChartsRow() {
  const { revenueTrend, certificationPipeline, categoryHorizontal } = useDashboardData();

  return (
    <div className={equalHeightGrid3Class}>
      <ChartShell fillHeight title="Revenue Overview" subtitle="Registration, certification & renewal">
        <ChartFrame height={MINI_H}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueTrend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="kpiRevGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#27AE60" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#27AE60" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" tick={chartAxisTick} axisLine={false} tickLine={false} />
              <YAxis tick={chartAxisTick} axisLine={false} tickLine={false} width={40} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip contentStyle={chartTooltipStyle} cursor={chartHoverProps.cursor} formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, ""]} />
              <Area
                type="monotone"
                dataKey="certification"
                stroke="#27AE60"
                fill="url(#kpiRevGrad)"
                name="Certification"
                isAnimationActive
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartFrame>
      </ChartShell>

      <ChartShell fillHeight title="Certification Pipeline" subtitle="Certified vs pending applications">
        <ChartFrame height={MINI_H}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={certificationPipeline} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" tick={chartAxisTick} axisLine={false} tickLine={false} />
              <YAxis tick={chartAxisTick} axisLine={false} tickLine={false} width={36} />
              <Tooltip contentStyle={chartTooltipStyle} cursor={chartHoverProps.cursor} />
              <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" iconSize={7} />
              <Line type="monotone" dataKey="certified" stroke="#27AE60" strokeWidth={2.5} dot={false} name="Certified" isAnimationActive activeDot={chartHoverProps.activeDot} />
              <Line type="monotone" dataKey="pending" stroke="#F59E0B" strokeWidth={2} dot={false} name="Pending" isAnimationActive animationBegin={150} activeDot={chartHoverProps.activeDot} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      </ChartShell>

      <ChartShell fillHeight title="Top Categories" subtitle="Product distribution snapshot">
        <ChartFrame height={MINI_H}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryHorizontal.slice(0, 5)} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="name" tick={chartAxisTick} axisLine={false} tickLine={false} interval={0} angle={-20} textAnchor="end" height={48} />
              <YAxis tick={chartAxisTick} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={chartTooltipStyle} cursor={chartHoverProps.cursor} />
              <Bar dataKey="count" fill="#3498DB" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive activeBar={chartHoverProps.barActiveStyle} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>
      </ChartShell>
    </div>
  );
}
