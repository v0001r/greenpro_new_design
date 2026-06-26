"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Award,
  Bell,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Package,
  type LucideIcon,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PortalDataCard } from "@/components/portal/portal-data-card";
import { PortalPage } from "@/components/portal/portal-page";
import { PortalActionCell, PortalRowActions } from "@/components/portal/portal-actions";
import {
  PortalTableCell,
  PortalTableHead,
  PortalTableRow,
  PortalTableTh,
  PortalTableWrap,
} from "@/components/portal/portal-table";
import { PortalStatCard, PortalStatsGrid } from "@/components/portal/portal-stat-card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatVendorKpiFooter,
  formatVendorKpiValue,
  type VendorDashboardKpiCard,
  type VendorDashboardKpiKey,
  type VendorDashboardOverview,
  type VendorRecentActivityRow,
  type VendorRecentEoiRow,
} from "@/lib/vendorDashboardOverviewApi";
import { vendorRoute } from "@/lib/publicPath";
import { resolveRecentEoiViewPathWithLookup } from "@/lib/vendorRecentEoiNavigation";
import { cn } from "@/lib/cn";

const chartCardClass =
  "rounded-2xl border border-black/[0.05] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_-12px_rgba(0,0,0,0.08)]";

const KPI_META: Record<
  VendorDashboardKpiKey,
  { icon: LucideIcon; iconBg: string; iconColor: string }
> = {
  totalProducts: { icon: Package, iconBg: "bg-[#DCFCE7]", iconColor: "text-[#15803D]" },
  pendingApprovals: { icon: Clock, iconBg: "bg-[#FEF3C7]", iconColor: "text-[#D97706]" },
  eoisSubmitted: { icon: FileText, iconBg: "bg-[#DBEAFE]", iconColor: "text-[#2563EB]" },
  urnsGenerated: { icon: Award, iconBg: "bg-[#DCFCE7]", iconColor: "text-[#15803D]" },
  certifiedProducts: { icon: CheckCircle2, iconBg: "bg-[#DCFCE7]", iconColor: "text-[#15803D]" },
  paymentsDue: { icon: CreditCard, iconBg: "bg-[#FEE2E2]", iconColor: "text-[#EF4444]" },
};

const STATUS_VARIANT: Record<string, "success" | "warning" | "destructive" | "info" | "default"> = {
  certified: "success",
  approved: "success",
  pending: "info",
  "under review": "warning",
  rejected: "destructive",
};

const ACTIVITY_META: Record<
  VendorRecentActivityRow["type"],
  { icon: LucideIcon; className: string }
> = {
  success: { icon: CheckCircle2, className: "text-[#15803D] bg-[#DCFCE7]" },
  info: { icon: FileText, className: "text-[#2563EB] bg-[#DBEAFE]" },
  warning: { icon: AlertCircle, className: "text-[#D97706] bg-[#FEF3C7]" },
  danger: { icon: Bell, className: "text-[#EF4444] bg-[#FEE2E2]" },
};

function statusVariant(label: string) {
  return STATUS_VARIANT[label.trim().toLowerCase()] ?? "default";
}

function kpiMeta(card: VendorDashboardKpiCard) {
  return KPI_META[card.key as VendorDashboardKpiKey] ?? KPI_META.totalProducts;
}

function RegistrationCertificationTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ dataKey?: string; value?: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs shadow-sm">
      <p className="mb-1 font-medium text-[#111827]">{label}</p>
      {payload.map((entry) => {
        const key = String(entry.dataKey ?? "");
        const color = key === "registrations" ? "#16A34A" : "#2563EB";
        const name = key === "registrations" ? "registrations" : "certifications";
        return (
          <p key={key} style={{ color }} className="font-medium capitalize">
            {name} : {entry.value ?? 0}
          </p>
        );
      })}
    </div>
  );
}

export function VendorDashboardOverview({
  data,
  vendorName,
  loading,
}: {
  data: VendorDashboardOverview;
  vendorName?: string;
  loading?: boolean;
}) {
  const router = useRouter();
  const [openingEoiNo, setOpeningEoiNo] = useState<string | null>(null);

  const handleRecentEoiView = useCallback(
    async (row: VendorRecentEoiRow) => {
      if (openingEoiNo) return;
      setOpeningEoiNo(row.eoiNo);
      try {
        const path = await resolveRecentEoiViewPathWithLookup(row);
        if (!path) {
          toast.error("Unable to open URN details for this EOI.");
          return;
        }
        router.push(vendorRoute(path));
      } catch {
        toast.error("Failed to load EOI details.");
      } finally {
        setOpeningEoiNo(null);
      }
    },
    [openingEoiNo, router]
  );

  const trendYMax = data.registrationCertificationTrend.yAxis.suggestedMax;
  const categoryMax = Math.max(8, ...data.productsByCategory.items.map((row) => row.count));
  const categoryTicks = [
    0,
    Math.round(categoryMax / 4),
    Math.round(categoryMax / 2),
    Math.round((categoryMax * 3) / 4),
    categoryMax,
  ];

  if (loading) {
    return (
      <PortalPage>
        <div className="flex min-h-[420px] items-center justify-center text-sm text-[#8E8E93]">
          Loading dashboard…
        </div>
      </PortalPage>
    );
  }

  return (
    <PortalPage>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#111827]">Dashboard</h1>
          <p className="mt-0.5 text-sm text-[#6B7280]">
            {vendorName
              ? `Welcome back, ${vendorName}. Here's your overview.`
              : "Welcome back. Here's your overview."}
          </p>
        </div>
        <Link
          href={vendorRoute("/product-registration/single")}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#15803D] px-6 text-sm font-semibold text-white transition hover:bg-[#166534]"
        >
          <Package className="h-4 w-4" />
          Register Product
        </Link>
      </div>

      <PortalStatsGrid>
        {data.kpiCards.map((card) => {
          const meta = kpiMeta(card);
          const footer = formatVendorKpiFooter(card);
          return (
            <PortalStatCard
              key={card.key}
              label={card.label}
              value={formatVendorKpiValue(card)}
              change={footer?.text}
              changePositive={footer?.positive}
              icon={meta.icon}
              iconWrapperClassName={meta.iconBg}
              iconClassName={meta.iconColor}
            />
          );
        })}
      </PortalStatsGrid>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={cn("lg:col-span-2", chartCardClass)}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#111827]">
                {data.registrationCertificationTrend.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                {data.registrationCertificationTrend.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#6B7280]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
                Registrations
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
                Certifications
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={data.registrationCertificationTrend.chart}>
              <defs>
                <linearGradient id="vendorGradReg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16A34A" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="vendorGradCert" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#6B7280" }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 12, fill: "#6B7280" }}
                axisLine={false}
                tickLine={false}
                domain={[0, trendYMax]}
                ticks={Array.from({ length: 5 }, (_, i) => Math.round((trendYMax / 4) * i))}
                allowDecimals={false}
              />
              <Tooltip content={<RegistrationCertificationTooltip />} />
              <Area type="monotone" dataKey="registrations" stroke="#16A34A" strokeWidth={2} fill="url(#vendorGradReg)" dot={false} />
              <Area type="monotone" dataKey="certifications" stroke="#2563EB" strokeWidth={2} fill="url(#vendorGradCert)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className={chartCardClass}>
          <h3 className="mb-1 text-sm font-semibold text-[#111827]">{data.productStatus.title}</h3>
          <p className="mb-4 text-xs text-[#6B7280]">{data.productStatus.subtitle}</p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={data.productStatus.items}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={3}
                dataKey="count"
                nameKey="label"
                strokeWidth={0}
              >
                {data.productStatus.items.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {data.productStatus.items.map((slice) => (
              <div key={slice.key} className="flex items-center gap-2 text-xs">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
                <span className="text-[#6B7280]">{slice.label}</span>
                <span className="ml-auto font-semibold text-[#111827]">{slice.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={chartCardClass}>
          <h3 className="mb-1 text-sm font-semibold text-[#111827]">{data.productsByCategory.title}</h3>
          <p className="mb-4 text-xs text-[#6B7280]">{data.productsByCategory.subtitle}</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.productsByCategory.items} layout="vertical" margin={{ left: 4, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} domain={[0, categoryMax]} ticks={categoryTicks} allowDecimals={false} />
              <YAxis dataKey="label" type="category" tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} width={70} />
              <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
              <Bar dataKey="count" fill="#16A34A" radius={[0, 4, 4, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-2">
          <PortalDataCard className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-black/[0.05] p-5 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#111827]">{data.recentEois.title}</h3>
                <p className="mt-0.5 text-xs text-[#6B7280]">{data.recentEois.subtitle}</p>
              </div>
              <Link
                href={vendorRoute(data.recentEois.viewAllHref || "/eoi-list")}
                className="text-xs font-medium text-[#15803D] hover:underline"
              >
                View All →
              </Link>
            </div>
            <PortalTableWrap>
              <PortalTableHead>
                <PortalTableTh>EOI Number</PortalTableTh>
                <PortalTableTh>Product</PortalTableTh>
                <PortalTableTh className="hidden md:table-cell">Category</PortalTableTh>
                <PortalTableTh className="hidden sm:table-cell">Date</PortalTableTh>
                <PortalTableTh>Status</PortalTableTh>
                <PortalTableTh align="center">Action</PortalTableTh>
              </PortalTableHead>
              <tbody>
                {data.recentEois.items.length === 0 ? (
                  <PortalTableRow>
                    <PortalTableCell colSpan={6} className="py-8 text-center text-sm text-[#8E8E93]">
                      No recent EOIs.
                    </PortalTableCell>
                  </PortalTableRow>
                ) : (
                  data.recentEois.items.map((row) => (
                    <PortalTableRow key={row.eoiNo}>
                      <PortalTableCell className="font-mono text-sm font-medium text-[#15803D]">
                        {row.eoiNo}
                      </PortalTableCell>
                      <PortalTableCell className="text-sm font-semibold text-[#111827]">
                        {row.productName}
                      </PortalTableCell>
                      <PortalTableCell className="hidden text-sm text-[#6B7280] md:table-cell">
                        {row.categoryName}
                      </PortalTableCell>
                      <PortalTableCell className="hidden text-sm text-[#6B7280] sm:table-cell">
                        {row.date}
                      </PortalTableCell>
                      <PortalTableCell>
                        <StatusBadge variant={statusVariant(row.statusLabel)}>{row.statusLabel}</StatusBadge>
                      </PortalTableCell>
                      <PortalActionCell>
                        <PortalRowActions
                          showEdit={false}
                          showDelete={false}
                          disabled={openingEoiNo === row.eoiNo}
                          onView={() => void handleRecentEoiView(row)}
                        />
                      </PortalActionCell>
                    </PortalTableRow>
                  ))
                )}
              </tbody>
            </PortalTableWrap>
          </PortalDataCard>
        </div>
      </div>

      <div className="rounded-xl border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#111827]">{data.recentActivity.title}</h3>
          <span className="text-xs text-[#6B7280]">{data.recentActivity.subtitle}</span>
        </div>
        <div className="space-y-3">
          {data.recentActivity.items.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#8E8E93]">No recent activity.</p>
          ) : (
            data.recentActivity.items.map((item) => {
              const meta = ACTIVITY_META[item.type] ?? ACTIVITY_META.info;
              const Icon = meta.icon;
              return (
                <div
                  key={item.key}
                  className="flex items-start gap-3 rounded-lg p-3 transition-colors hover:bg-[#F9FAFB]"
                >
                  <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", meta.className)}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-[#111827]">{item.text}</p>
                    <p className="mt-0.5 text-xs text-[#6B7280]">{item.relativeTime}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </PortalPage>
  );
}
