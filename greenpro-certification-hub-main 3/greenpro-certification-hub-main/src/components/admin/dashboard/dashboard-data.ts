import {
  CheckCircle2,
  DollarSign,
  Factory,
  Package,
  Clock,
  AlertTriangle,
  Users,
  FileText,
  type LucideIcon,
} from "lucide-react";

export { PERIOD_OPTIONS, type DashboardPeriod } from "./dashboard-types";

export const categoryDistribution = [
  { name: "Cement", products: 245, sales: 18500 },
  { name: "Steel", products: 190, sales: 14200 },
  { name: "Building", products: 155, sales: 13500 },
  { name: "Chemicals", products: 130, sales: 12800 },
  { name: "Energy", products: 98, sales: 9500 },
  { name: "Consumer", products: 85, sales: 7800 },
];

export const categoryPerformance = [
  { name: "Cement", value: 21, color: "#15803D" },
  { name: "Steel", value: 16, color: "#007AFF" },
  { name: "Building", value: 14, color: "#FF9500" },
  { name: "Chemicals", value: 13, color: "#FF3B30" },
  { name: "Energy", value: 11, color: "#AF52DE" },
  { name: "Other", value: 25, color: "#8E8E93" },
];

export const revenueTrend = [
  { month: "Jan", revenue: 38000 },
  { month: "Feb", revenue: 36500 },
  { month: "Mar", revenue: 34000 },
  { month: "Apr", revenue: 42000 },
  { month: "May", revenue: 45000 },
  { month: "Jun", revenue: 48000 },
  { month: "Jul", revenue: 46000 },
  { month: "Aug", revenue: 52000 },
  { month: "Sep", revenue: 51000 },
  { month: "Oct", revenue: 55000 },
  { month: "Nov", revenue: 59000 },
  { month: "Dec", revenue: 63000 },
];

/** Product / certification status mix — overview donut */
export const statusBreakdown = [
  { name: "Certified", value: 41, color: "#15803D" },
  { name: "Un-certified", value: 31, color: "#007AFF" },
  { name: "Pending", value: 18, color: "#FF9500" },
  { name: "Expired", value: 6, color: "#FF3B30" },
  { name: "Rejected", value: 4, color: "#8E8E93" },
];

export const verifiedData = [
  { name: "Verified", value: 342, color: "#15803D" },
  { name: "Unverified", value: 128, color: "#FF9500" },
];

export const certifiedData = [
  { month: "Jan", certified: 45, uncertified: 72 },
  { month: "Feb", certified: 52, uncertified: 75 },
  { month: "Mar", certified: 58, uncertified: 68 },
  { month: "Apr", certified: 68, uncertified: 94 },
  { month: "May", certified: 75, uncertified: 82 },
  { month: "Jun", certified: 88, uncertified: 78 },
  { month: "Jul", certified: 95, uncertified: 72 },
  { month: "Aug", certified: 105, uncertified: 68 },
  { month: "Sep", certified: 108, uncertified: 65 },
  { month: "Oct", certified: 112, uncertified: 62 },
  { month: "Nov", certified: 118, uncertified: 58 },
  { month: "Dec", certified: 140, uncertified: 55 },
];

export const expiredImpact = [
  { month: "Jan", expired: 10, impact: 2800 },
  { month: "Feb", expired: 7, impact: 2100 },
  { month: "Mar", expired: 14, impact: 3600 },
  { month: "Apr", expired: 21, impact: 4500 },
  { month: "May", expired: 15, impact: 3200 },
  { month: "Jun", expired: 10, impact: 2600 },
  { month: "Jul", expired: 25, impact: 5500 },
  { month: "Aug", expired: 13, impact: 3100 },
  { month: "Sep", expired: 8, impact: 2200 },
  { month: "Oct", expired: 18, impact: 4200 },
  { month: "Nov", expired: 12, impact: 3000 },
  { month: "Dec", expired: 16, impact: 3800 },
];

export const rejectedData = [
  { month: "Jan", count: 8 },
  { month: "Feb", count: 12 },
  { month: "Mar", count: 15 },
  { month: "Apr", count: 10 },
  { month: "May", count: 14 },
  { month: "Jun", count: 18 },
  { month: "Jul", count: 7 },
  { month: "Aug", count: 11 },
  { month: "Sep", count: 13 },
  { month: "Oct", count: 6 },
  { month: "Nov", count: 14 },
  { month: "Dec", count: 16 },
];

/** Recent product / certification reviews — maps to Product module workflows */
export const recentRecords = [
  { name: "BONDTITE UNIWELD — Astral Limited", id: "GPASL139078", category: "Construction Chemicals", status: "Pending", date: "2026-04-03", value: "Un-certified", assignee: "Review queue" },
  { name: "FILLX SFEG — Milton Company", id: "GPASL139082", category: "Construction Chemicals", status: "Pending", date: "2026-04-02", value: "Un-certified", assignee: "Review queue" },
  { name: "BONDCRETE — Certified renewal", id: "GPASL138950", category: "Construction Chemicals", status: "Active", date: "2026-04-01", value: "Certified", assignee: "Certified Products" },
  { name: "ECO PLASTER — Expiring soon", id: "GPASL138880", category: "Building Materials", status: "Active", date: "2026-03-31", value: "Certified", assignee: "Certified Products" },
  { name: "GS REBAR 10MM — Verification", id: "GPASL139033", category: "Steel", status: "Pending", date: "2026-03-30", value: "Unverified", assignee: "Verified tab" },
  { name: "BIO CEMENT — Expired cert.", id: "GPASL138800", category: "Cement", status: "Overdue", date: "2026-03-29", value: "Expired", assignee: "Expired Products" },
];

export type ActivityItem = {
  icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  text: string;
  time: string;
};

export const recentActivity: ActivityItem[] = [
  { icon: CheckCircle2, iconColor: "text-[#15803D]", iconBg: "bg-[#DCFCE7]", text: "Product BONDCRETE certified under GPASL138950", time: "2 min ago" },
  { icon: DollarSign, iconColor: "text-[#007AFF]", iconBg: "bg-[#E8F4FF]", text: "Payment of ₹12,500 received for URN-20260310", time: "15 min ago" },
  { icon: AlertTriangle, iconColor: "text-[#FF9500]", iconBg: "bg-[#FFF4E5]", text: "BIO CEMENT certificate expired — renewal required", time: "32 min ago" },
  { icon: Users, iconColor: "text-[#15803D]", iconBg: "bg-[#DCFCE7]", text: "Manufacturer 'prabha vendor' submitted un-certified EOIs", time: "1 hr ago" },
  { icon: FileText, iconColor: "text-[#8E8E93]", iconBg: "bg-[#F2F2F7]", text: "New certification request REQ-2026-0412 pending review", time: "2 hrs ago" },
];

export const quickLinks = [
  { label: "Manufacturers", path: "/admin/manufacturers", icon: Factory },
  { label: "Product", path: "/admin/products?tab=uncertified", icon: Package },
  { label: "Payments", path: "/admin/payments", icon: DollarSign },
  { label: "Categories", path: "/admin/categories", icon: Package },
] as const;

export const kpiMetrics = [
  { label: "Manufacturers", value: "470", change: "+4.2%", positive: true, icon: Factory, iconBg: "bg-[#DCFCE7]", iconColor: "text-[#15803D]" },
  { label: "Certified Products", value: "1,016", change: "+12.5%", positive: true, icon: Package, iconBg: "bg-[#E8F4FF]", iconColor: "text-[#007AFF]" },
  { label: "Revenue (MTD)", value: "₹5.67L", change: "+8.3%", positive: true, icon: DollarSign, iconBg: "bg-[#FFF4E5]", iconColor: "text-[#FF9500]" },
  { label: "Pending Reviews", value: "47", change: "-5.2%", positive: false, icon: Clock, iconBg: "bg-[#FFEBEE]", iconColor: "text-[#FF3B30]" },
] as const;
