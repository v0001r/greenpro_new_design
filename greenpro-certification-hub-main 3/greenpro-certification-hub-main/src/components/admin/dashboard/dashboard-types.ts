import type { LucideIcon } from "lucide-react";

export const KPI_CATEGORIES = [
  "business",
  "operations",
  "compliance",
  "products",
  "risk",
] as const;

export type KpiCategory = (typeof KPI_CATEGORIES)[number];

export const KPI_CATEGORY_LABELS: Record<KpiCategory, string> = {
  business: "Business Performance",
  operations: "Operational Efficiency",
  compliance: "Compliance & Quality",
  products: "Product & Category",
  risk: "Risk & Opportunity",
};

export const PERIOD_OPTIONS = [
  "This Week",
  "This Month",
  "This Quarter",
  "This Year",
] as const;

export type DashboardPeriod = (typeof PERIOD_OPTIONS)[number];

export type DashboardFilters = {
  period: DashboardPeriod;
  year: string;
  month: string;
  manufacturer: string;
  category: string;
  sector: string;
  status: string;
  location: string;
};

export const DEFAULT_DASHBOARD_FILTERS: DashboardFilters = {
  period: "This Month",
  year: "All Years",
  month: "All Months",
  manufacturer: "All Manufacturers",
  category: "All Categories",
  sector: "All Sectors",
  status: "All Statuses",
  location: "All Locations",
};

export type KpiMetric = {
  id: string;
  label: string;
  value: string;
  change?: string;
  positive?: boolean;
  definition?: string;
  formula?: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  category: KpiCategory;
};

export type DashboardAlert = {
  id: string;
  type: "warning" | "success" | "info" | "danger";
  title: string;
  message: string;
  href?: string;
};

export type FunnelStage = {
  stage: string;
  count: number;
  dropOff?: number;
};
