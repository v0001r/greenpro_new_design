"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Award,
  Clock,
  CreditCard,
  Factory,
  IndianRupee,
  Percent,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  DASHBOARD_KPI_CARD_LINKS,
  DASHBOARD_KPI_CARD_ORDER,
  DASHBOARD_KPI_PERMISSION_MESSAGE,
  formatDashboardKpiMainValue,
  formatDashboardKpiSubText,
  type DashboardKpiCards,
} from "@/lib/adminDashboardKpiCardsApi";
import { dashboardInteractiveCardClass } from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const CARD_ICONS: Record<keyof DashboardKpiCards, { icon: LucideIcon; iconBg: string; iconColor: string }> = {
  activeManufacturers: {
    icon: Users,
    iconBg: "bg-violet-50 dark:bg-violet-950/40",
    iconColor: "text-violet-600",
  },
  certifiedProducts: {
    icon: Award,
    iconBg: "bg-emerald-50 dark:bg-emerald-950/40",
    iconColor: "text-[#27AE60]",
  },
  pendingApplications: {
    icon: Clock,
    iconBg: "bg-amber-50 dark:bg-amber-950/40",
    iconColor: "text-amber-600",
  },
  transactions: {
    icon: CreditCard,
    iconBg: "bg-blue-50 dark:bg-blue-950/40",
    iconColor: "text-blue-600",
  },
  certificationSuccessRate: {
    icon: Percent,
    iconBg: "bg-sky-50 dark:bg-sky-950/40",
    iconColor: "text-sky-600",
  },
  totalRevenue: {
    icon: IndianRupee,
    iconBg: "bg-emerald-50 dark:bg-emerald-950/40",
    iconColor: "text-[#27AE60]",
  },
  pendingRenewals: {
    icon: Factory,
    iconBg: "bg-orange-50 dark:bg-orange-950/40",
    iconColor: "text-orange-600",
  },
  expiredCertifications: {
    icon: AlertTriangle,
    iconBg: "bg-red-50 dark:bg-red-950/40",
    iconColor: "text-red-600",
  },
};

function KpiSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-stretch xl:grid-cols-4 [&>*]:h-full">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className={cn(dashboardInteractiveCardClass, "min-h-[160px] animate-pulse p-4")}
        />
      ))}
    </div>
  );
}

function KpiCard({
  cardKey,
  card,
  index,
}: {
  cardKey: keyof DashboardKpiCards;
  card: DashboardKpiCards[keyof DashboardKpiCards];
  index: number;
}) {
  const meta = CARD_ICONS[cardKey];
  const Icon = meta.icon;
  const href = DASHBOARD_KPI_CARD_LINKS[cardKey];
  const mainValue = formatDashboardKpiMainValue(cardKey, card);
  const subText = formatDashboardKpiSubText(cardKey, card.subMetrics);

  const inner = (
    <>
      <div className="flex items-start justify-between">
        <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", meta.iconBg)}>
          <Icon className={cn("h-5 w-5", meta.iconColor)} />
        </div>
      </div>
      <p className="mt-3 text-[12px] font-medium text-gray-500 dark:text-gray-400">{card.label}</p>
      <p className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-gray-900 dark:text-gray-100">
        {mainValue}
      </p>
      <p className="mt-1 text-[11px] leading-snug text-gray-400 dark:text-gray-500">{subText}</p>
    </>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.04, ease: [0.4, 0, 0.2, 1] }}
      whileHover={{ y: -5, scale: 1.015 }}
      className={cn(dashboardInteractiveCardClass, "flex h-full min-h-[160px] flex-col p-4")}
    >
      {href ? (
        <Link href={href} className="flex flex-1 flex-col outline-none">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </motion.div>
  );
}

export function DashboardKpiGrid({
  cards,
  loading,
  permissionDenied,
  error,
  onRetry,
}: {
  cards: DashboardKpiCards | null;
  loading?: boolean;
  permissionDenied?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  if (loading) return <KpiSkeletonGrid />;

  if (permissionDenied) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-6 text-center text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
      >
        {DASHBOARD_KPI_PERMISSION_MESSAGE}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
      >
        <span>{error}</span>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-red-50 dark:border-red-700 dark:bg-transparent"
          >
            Retry
          </button>
        ) : null}
      </div>
    );
  }

  if (!cards) return null;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-stretch xl:grid-cols-4 [&>*]:h-full">
      {DASHBOARD_KPI_CARD_ORDER.map((key, i) => (
        <KpiCard key={key} cardKey={key} card={cards[key]} index={i} />
      ))}
    </div>
  );
}
