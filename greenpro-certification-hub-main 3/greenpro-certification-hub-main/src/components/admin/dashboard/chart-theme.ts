import type { CSSProperties } from "react";

/** Shared Recharts styling for admin dashboard */

export const CHART = {
  green: "#15803D",
  greenLight: "#DCFCE7",
  blue: "#007AFF",
  orange: "#FF9500",
  red: "#FF3B30",
  purple: "#AF52DE",
  teal: "#30B0C7",
  grid: "rgba(0,0,0,0.06)",
  axis: "#8E8E93",
  muted: "#C7C7CC",
} as const;

export const chartTooltipStyle: CSSProperties = {
  background: "#FFFFFF",
  border: "1px solid rgba(39,174,96,0.15)",
  borderRadius: 14,
  fontSize: 13,
  boxShadow: "0 12px 32px rgba(39,174,96,0.12)",
  padding: "10px 14px",
};

export const chartGradients = {
  green: { id: "gradGreen", from: "#15803D", to: "#22C55E" },
  blue: { id: "gradBlue", from: "#007AFF", to: "#60A5FA" },
  orange: { id: "gradOrange", from: "#FF9500", to: "#FBBF24" },
  red: { id: "gradRed", from: "#FF3B30", to: "#F87171" },
} as const;

export const chartAxisTick = { fontSize: 11, fill: CHART.axis };
