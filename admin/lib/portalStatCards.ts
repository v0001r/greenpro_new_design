import type { LucideIcon } from "lucide-react";
import { CheckCircle2, XCircle } from "lucide-react";
import type { PageBannerStat } from "@/components/ds/page-banner";
import type { PortalStatCardProps } from "@/components/portal/portal-stat-card";

export function countCreatedThisMonth(
  dates: (string | Date | number | null | undefined)[]
): number {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  return dates.filter((d) => {
    if (d === null || d === undefined) return false;
    const dt =
      typeof d === "string" ? new Date(d) : typeof d === "number" ? new Date(d) : d;
    if (Number.isNaN(dt.getTime())) return false;
    return dt.getFullYear() === y && dt.getMonth() === m;
  }).length;
}

export function buildTotalActiveInactiveStats(opts: {
  totalLabel: string;
  totalIcon: LucideIcon;
  total: number;
  active: number;
  inactive: number;
  activeMonthlyDates?: (string | Date | number | null | undefined)[];
  inactiveMonthlyDates?: (string | Date | number | null | undefined)[];
}): PortalStatCardProps[] {
  const { totalLabel, totalIcon, total, active, inactive } = opts;
  const activePct = total > 0 ? Math.round((active / total) * 100) : 0;
  const inactivePct = total > 0 ? Math.round((inactive / total) * 100) : 0;
  const activeThisMonth = opts.activeMonthlyDates
    ? countCreatedThisMonth(opts.activeMonthlyDates)
    : undefined;
  const inactiveThisMonth = opts.inactiveMonthlyDates
    ? countCreatedThisMonth(opts.inactiveMonthlyDates)
    : undefined;

  return [
    {
      label: totalLabel,
      value: total,
      icon: totalIcon,
      iconWrapperClassName: "bg-[#DCFCE7]",
      iconClassName: "text-[#15803D]",
      visual: "sparkline",
      chartColor: "#15803D",
      sparkBase: total,
    },
    {
      label: "Active",
      value: active,
      icon: CheckCircle2,
      iconWrapperClassName: "bg-blue-50 dark:bg-blue-950/40",
      iconClassName: "text-blue-600 dark:text-blue-400",
      visual: "donut",
      chartColor: "#2563EB",
      percent: activePct,
      monthlyCount: activeThisMonth,
    },
    {
      label: "Inactive",
      value: inactive,
      icon: XCircle,
      iconWrapperClassName: "bg-red-50 dark:bg-red-950/40",
      iconClassName: "text-red-500 dark:text-red-400",
      visual: "donut",
      chartColor: "#EF4444",
      percent: inactivePct,
      monthlyCount: inactiveThisMonth,
    },
  ];
}

export function buildCountShareStats(opts: {
  totalLabel: string;
  totalIcon: LucideIcon;
  total: number;
  segments: Array<{
    label: string;
    value: number;
    icon: LucideIcon;
    iconWrapperClassName: string;
    iconClassName: string;
    chartColor: string;
    trendPositive?: boolean;
  }>;
}): PortalStatCardProps[] {
  const { totalLabel, totalIcon, total, segments } = opts;
  const cards: PortalStatCardProps[] = [
    {
      label: totalLabel,
      value: total,
      icon: totalIcon,
      iconWrapperClassName: "bg-[#DCFCE7]",
      iconClassName: "text-[#15803D]",
      visual: "sparkline",
      chartColor: "#15803D",
      sparkBase: total,
    },
  ];

  for (const seg of segments) {
    const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
    cards.push({
      label: seg.label,
      value: seg.value,
      icon: seg.icon,
      iconWrapperClassName: seg.iconWrapperClassName,
      iconClassName: seg.iconClassName,
      visual: "donut",
      chartColor: seg.chartColor,
      percent: pct,
    });
  }

  return cards;
}

/** Convert listing stat cards to vendor-style PageBanner stats. */
export function portalStatCardsToBannerStats(
  cards: Array<Pick<PortalStatCardProps, "label" | "value" | "icon">>
): PageBannerStat[] {
  return cards.map((card) => ({
    id: card.label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    label: card.label,
    value: String(card.value),
    icon: card.icon,
  }));
}
