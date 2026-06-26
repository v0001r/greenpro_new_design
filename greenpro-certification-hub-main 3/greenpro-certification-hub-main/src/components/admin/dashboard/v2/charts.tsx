"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartShell } from "./chart-shell";
import { ChartFrame } from "./chart-frame";
import { ChartLegend } from "@/components/admin/dashboard/dashboard-chart-card";
import { CHART, chartAxisTick, chartTooltipStyle } from "@/components/admin/dashboard/chart-theme";
import { visitorAnalyticsData } from "./data";
import { useDashboardData } from "./dashboard-data-provider";
import { chartHoverProps } from "./interactive-card";

const CHART_H = 280;

const tooltipProps = {
  contentStyle: chartTooltipStyle,
  cursor: chartHoverProps.cursor,
};

function RevenueTrendChart() {
  const { revenueTrend } = useDashboardData();
  return (
    <ChartShell fillHeight title="Revenue Trend" subtitle="Monthly revenue by type">
      <ChartFrame height={CHART_H}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={revenueTrend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gradReg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#27AE60" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#27AE60" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="gradCert" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3498DB" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#3498DB" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="gradRenew" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E67E22" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#E67E22" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="month" tick={chartAxisTick} axisLine={false} tickLine={false} />
            <YAxis
              tick={chartAxisTick}
              axisLine={false}
              tickLine={false}
              width={48}
              tickFormatter={(v) => `₹${v / 1000}k`}
            />
            <Tooltip
              {...tooltipProps}
              formatter={(v: number, name: string) => [`₹${v.toLocaleString("en-IN")}`, name]}
            />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} iconType="circle" iconSize={8} />
            <Area
              type="monotone"
              dataKey="registration"
              stackId="1"
              stroke="#27AE60"
              fill="url(#gradReg)"
              name="Registration"
              isAnimationActive
              animationDuration={1200}
            />
            <Area
              type="monotone"
              dataKey="certification"
              stackId="1"
              stroke="#3498DB"
              fill="url(#gradCert)"
              name="Certification"
              isAnimationActive
              animationDuration={1200}
              animationBegin={200}
            />
            <Area
              type="monotone"
              dataKey="renewal"
              stackId="1"
              stroke="#E67E22"
              fill="url(#gradRenew)"
              name="Renewal"
              isAnimationActive
              animationDuration={1200}
              animationBegin={400}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartFrame>
    </ChartShell>
  );
}

function RevenueGrowthChart() {
  const { revenueGrowth } = useDashboardData();
  return (
    <ChartShell fillHeight title="Revenue Growth" subtitle="Current year vs previous year">
      <ChartFrame height={CHART_H}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={revenueGrowth} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="month" tick={chartAxisTick} axisLine={false} tickLine={false} />
            <YAxis
              tick={chartAxisTick}
              axisLine={false}
              tickLine={false}
              width={48}
              tickFormatter={(v) => `₹${v / 1000}k`}
            />
            <Tooltip {...tooltipProps} formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, ""]} />
            <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" iconSize={8} />
            <Line
              type="monotone"
              dataKey="current"
              stroke="#27AE60"
              strokeWidth={2.5}
              dot={false}
            name="Current Year"
            isAnimationActive
            animationDuration={1500}
            activeDot={chartHoverProps.activeDot}
          />
          <Line
            type="monotone"
            dataKey="previous"
            stroke="#BDC3C7"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
            name="Previous Year"
            isAnimationActive
            animationDuration={1500}
            animationBegin={300}
            activeDot={chartHoverProps.activeDot}
          />
          </LineChart>
        </ResponsiveContainer>
      </ChartFrame>
    </ChartShell>
  );
}

function VendorDonutChart() {
  const { vendorVerification } = useDashboardData();
  const verified = vendorVerification[0].value;

  return (
    <ChartShell fillHeight title="Verified vs Un-verified Vendors" subtitle="Manufacturer verification status">
      <div className="relative">
        <ChartFrame height={CHART_H}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
            <Pie
              data={vendorVerification}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={105}
                dataKey="value"
                paddingAngle={3}
                strokeWidth={0}
                isAnimationActive
                animationDuration={1000}
              >
                {vendorVerification.map((e, i) => (
                  <Cell key={i} fill={e.color} />
                ))}
              </Pie>
              <Tooltip {...tooltipProps} formatter={(v: number) => [`${v}%`, "Share"]} />
            </PieChart>
          </ResponsiveContainer>
        </ChartFrame>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-gray-900">{verified}%</span>
          <span className="text-[11px] font-medium text-gray-500">Verified</span>
        </div>
      </div>
      <div className="mt-2 flex justify-center gap-6">
        {vendorVerification.map((d) => (
          <div key={d.name} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
            <span className="text-gray-600">{d.name}</span>
            <span className="font-semibold text-gray-900">{d.value}%</span>
          </div>
        ))}
      </div>
    </ChartShell>
  );
}

function OnlineOfflineChart() {
  const { onlineOffline } = useDashboardData();
  return (
    <ChartShell fillHeight title="Online vs Offline Certified Products" subtitle="Monthly certification channel split">
      <ChartFrame height={CHART_H}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={onlineOffline} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="month" tick={chartAxisTick} axisLine={false} tickLine={false} />
            <YAxis tick={chartAxisTick} axisLine={false} tickLine={false} width={36} />
            <Tooltip {...tooltipProps} />
            <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" iconSize={8} />
            <Bar dataKey="online" fill="#27AE60" radius={[4, 4, 0, 0]} name="Online" maxBarSize={28} isAnimationActive activeBar={chartHoverProps.barActiveStyle} />
            <Bar dataKey="offline" fill="#3498DB" radius={[4, 4, 0, 0]} name="Offline" maxBarSize={28} isAnimationActive animationBegin={200} activeBar={chartHoverProps.barActiveStyle} />
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </ChartShell>
  );
}

function CategoryHorizontalChart() {
  const { categoryHorizontal } = useDashboardData();
  return (
    <ChartShell fillHeight title="Category-wise Distribution" subtitle="Products by category">
      <ChartFrame height={CHART_H}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={categoryHorizontal}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
          >
            <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" horizontal={false} />
            <XAxis type="number" tick={chartAxisTick} axisLine={false} tickLine={false} />
            <YAxis
              type="category"
              dataKey="name"
              tick={chartAxisTick}
              axisLine={false}
              tickLine={false}
              width={72}
            />
            <Tooltip {...tooltipProps} />
            <Bar dataKey="count" fill="#27AE60" radius={[0, 6, 6, 0]} maxBarSize={20} isAnimationActive animationDuration={1000} activeBar={chartHoverProps.barActiveStyle} />
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </ChartShell>
  );
}

function TimeAtStageChart() {
  const { timeAtStage } = useDashboardData();
  return (
    <ChartShell fillHeight title="Time at Stage" subtitle="Average days spent at each stage">
      <ChartFrame height={CHART_H}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={timeAtStage} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="stage" tick={chartAxisTick} axisLine={false} tickLine={false} />
            <YAxis tick={chartAxisTick} axisLine={false} tickLine={false} width={32} tickFormatter={(v) => `${v}d`} />
            <Tooltip {...tooltipProps} formatter={(v: number) => [`${v} days`, "Avg. time"]} />
            <Bar dataKey="days" fill="#3498DB" radius={[6, 6, 0, 0]} maxBarSize={40} isAnimationActive activeBar={chartHoverProps.barActiveStyle} />
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </ChartShell>
  );
}

function RejectionTrendChart() {
  const { rejectionTrend } = useDashboardData();
  return (
    <ChartShell fillHeight title="Rejection Trend" subtitle="Monthly rejected product volume">
      <ChartFrame height={CHART_H}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rejectionTrend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="gradReject" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E74C3C" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#E74C3C" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="month" tick={chartAxisTick} axisLine={false} tickLine={false} />
            <YAxis tick={chartAxisTick} axisLine={false} tickLine={false} width={32} />
            <Tooltip {...tooltipProps} />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#E74C3C"
              fill="url(#gradReject)"
              name="Rejected"
              isAnimationActive
              animationDuration={1200}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartFrame>
    </ChartShell>
  );
}

function RejectionReasonsChart() {
  const { rejectionReasons } = useDashboardData();
  return (
    <ChartShell fillHeight title="Rejection Reasons" subtitle="Breakdown by cause">
      <ChartFrame height={CHART_H}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={rejectionReasons}
              cx="50%"
              cy="50%"
              innerRadius={64}
              outerRadius={100}
              dataKey="value"
              paddingAngle={2}
              strokeWidth={0}
              isAnimationActive
              animationDuration={1000}
            >
              {rejectionReasons.map((e, i) => (
                <Cell key={i} fill={e.color} />
              ))}
            </Pie>
            <Tooltip {...tooltipProps} formatter={(v: number) => [`${v}%`, "Share"]} />
          </PieChart>
        </ResponsiveContainer>
      </ChartFrame>
      <ChartLegend items={rejectionReasons.map((r) => ({ name: r.name, color: r.color, value: `${r.value}%` }))} />
    </ChartShell>
  );
}

function VisitorAnalyticsChart() {
  return (
    <ChartShell fillHeight title="Visitor Analytics" subtitle="Platform traffic and engagement">
      <ChartFrame height={CHART_H}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={visitorAnalyticsData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={CHART.grid} strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="month" tick={chartAxisTick} axisLine={false} tickLine={false} />
            <YAxis tick={chartAxisTick} axisLine={false} tickLine={false} width={48} />
            <Tooltip {...tooltipProps} />
            <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" iconSize={8} />
          <Line type="monotone" dataKey="visitors" stroke="#27AE60" strokeWidth={2.5} dot={false} name="Visitors" isAnimationActive activeDot={chartHoverProps.activeDot} />
          <Line type="monotone" dataKey="pageViews" stroke="#3498DB" strokeWidth={2} dot={false} name="Page Views" isAnimationActive animationBegin={200} activeDot={chartHoverProps.activeDot} />
          <Line type="monotone" dataKey="signups" stroke="#9B59B6" strokeWidth={2} dot={false} name="Sign-ups" isAnimationActive animationBegin={400} activeDot={chartHoverProps.activeDot} />
          </LineChart>
        </ResponsiveContainer>
      </ChartFrame>
    </ChartShell>
  );
}

export {
  RevenueTrendChart,
  RevenueGrowthChart,
  VendorDonutChart,
  OnlineOfflineChart,
  CategoryHorizontalChart,
  TimeAtStageChart,
  RejectionTrendChart,
  RejectionReasonsChart,
  VisitorAnalyticsChart,
};
