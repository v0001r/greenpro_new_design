import { cn } from "@/lib/cn";

/** Visual tokens aligned with greenpro-certification-hub admin dashboard v2 */

export const DASHBOARD_CANVAS_CLASS =
  "w-full min-h-[calc(100vh-3.25rem)] -m-5 bg-[#F4F5F7] p-5 pb-16 dark:bg-gray-950";

export const DASHBOARD_GREEN = "#27AE60";

export const dashboardInteractiveCardClass = cn(
  "rounded-2xl border border-gray-100 bg-white",
  "shadow-[0_1px_3px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.03)]",
  "transition-colors duration-300",
  "hover:border-[#27AE60]/25 hover:shadow-[0_12px_40px_rgba(39,174,96,0.1)]",
  "dark:border-gray-800 dark:bg-gray-900 dark:hover:border-emerald-500/30"
);

export const dashboardEqualHeightGridClass =
  "grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-stretch [&>*]:min-w-0 [&>*]:h-full";

export const dashboardChartTooltipStyle = {
  background: "#FFFFFF",
  border: "1px solid rgba(39,174,96,0.15)",
  borderRadius: 14,
  fontSize: 13,
  boxShadow: "0 12px 32px rgba(39,174,96,0.12)",
  padding: "10px 14px",
} as const;

export const dashboardChartAxisTick = { fontSize: 11, fill: "#8E8E93" };

export const dashboardChartGrid = "rgba(0,0,0,0.06)";

export const dashboardFilterTrayClass = cn(
  "flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white p-2 shadow-sm",
  "dark:border-gray-700 dark:bg-gray-900"
);

export const dashboardPeriodTabActiveClass = "bg-[#27AE60] text-white shadow-sm";

export const dashboardPeriodTabIdleClass =
  "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100";

export const dashboardEqualHeightGrid3Class =
  "grid grid-cols-1 gap-5 xl:grid-cols-3 xl:items-stretch [&>*]:min-w-0 [&>*]:h-full";

export const dashboardOverviewGridClass =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:items-stretch xl:grid-cols-6 [&>*]:h-full";

export const LIST_BODY_MIN_HEIGHT = 336;
export const LIST_MAX_ROWS = 6;

/** Hub-style period tabs — `period` is API value; `custom` opens advanced filters */
export const DASHBOARD_PERIOD_TABS = [
  { label: "Today", period: "this_week" as const },
  { label: "Week", period: "this_week" as const },
  { label: "Month", period: "this_month" as const },
  { label: "Year", period: "this_year" as const },
  { label: "Custom", period: "custom" as const },
] as const;

export const chartHoverProps = {
  cursor: { stroke: "rgba(39,174,96,0.35)", strokeWidth: 1, strokeDasharray: "4 4" },
  activeDot: { r: 6, strokeWidth: 2, fill: "#fff", stroke: "#27AE60" },
  barActiveStyle: { fill: "#1e8f4e", opacity: 0.95 },
} as const;
