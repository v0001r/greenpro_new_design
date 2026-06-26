/** Static UI config + fallbacks for metrics not yet in domain entities */

export const PERIOD_TABS = ["Today", "Week", "Month", "Year", "Custom"] as const;

export const sustainabilityData = [
  { label: "Energy Saved", value: 85, color: "#27AE60" },
  { label: "Water Saved", value: 72, color: "#3498DB" },
  { label: "Recyclability", value: 68, color: "#9B59B6" },
  { label: "Carbon Offset", value: 92, color: "#2ECC71" },
];

export const visitorAnalyticsData = [
  { month: "Jan", visitors: 4200, pageViews: 12500, signups: 180 },
  { month: "Feb", visitors: 4800, pageViews: 14200, signups: 210 },
  { month: "Mar", visitors: 4500, pageViews: 13800, signups: 195 },
  { month: "Apr", visitors: 5200, pageViews: 15800, signups: 240 },
  { month: "May", visitors: 5800, pageViews: 17200, signups: 265 },
  { month: "Jun", visitors: 6200, pageViews: 18500, signups: 290 },
];
