"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CreditCard, FileText } from "lucide-react";
import { ChartShell } from "@/components/dashboard/hub/ChartShell";
import {
  formatDashboardOverviewAmount,
  type DashboardOverviewRecentApplication,
  type DashboardOverviewRecentPayment,
} from "@/lib/adminDashboardOverviewApi";
import {
  dashboardEqualHeightGridClass,
  LIST_BODY_MIN_HEIGHT,
  LIST_MAX_ROWS,
} from "@/lib/adminDashboardUi";
import { cn } from "@/lib/cn";

const PAYMENT_STATUS_COLORS: Record<"Paid" | "Pending", string> = {
  Paid: "bg-emerald-100 text-emerald-700",
  Pending: "bg-amber-100 text-amber-700",
};

const APPLICATION_STATUS_COLORS: Record<string, string> = {
  Certified: "bg-emerald-100 text-emerald-700",
  Pending: "bg-amber-100 text-amber-700",
  Submitted: "bg-blue-100 text-blue-700",
  Approved: "bg-emerald-100 text-emerald-700",
  Rejected: "bg-red-100 text-red-700",
  "Expiring Soon": "bg-amber-100 text-amber-700",
  Expired: "bg-red-100 text-red-700",
};

function StatusPill({ status, variant }: { status: string; variant: "payment" | "application" }) {
  const paymentClass =
    status === "Paid" || status === "Pending"
      ? PAYMENT_STATUS_COLORS[status as "Paid" | "Pending"]
      : "bg-gray-100 text-gray-600";
  const applicationClass = APPLICATION_STATUS_COLORS[status] ?? "bg-gray-100 text-gray-600";

  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
        variant === "payment" ? paymentClass : applicationClass
      )}
    >
      {status}
    </span>
  );
}

function ListBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden" style={{ minHeight: LIST_BODY_MIN_HEIGHT }}>
      <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">{children}</div>
    </div>
  );
}

function ListRow({
  children,
  index,
  className,
}: {
  children: React.ReactNode;
  index: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ x: 4, backgroundColor: "rgba(39,174,96,0.04)" }}
      className={cn(
        "flex h-14 items-center gap-3 rounded-xl border border-transparent px-3 transition-colors",
        className
      )}
    >
      {children}
    </motion.div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
      ))}
    </div>
  );
}

export function DashboardDetailsRow({
  recentPayments,
  recentApplications,
  loading,
}: {
  recentPayments: DashboardOverviewRecentPayment[];
  recentApplications: DashboardOverviewRecentApplication[];
  loading?: boolean;
}) {
  const payments = recentPayments.slice(0, LIST_MAX_ROWS);
  const applications = recentApplications.slice(0, LIST_MAX_ROWS);

  return (
    <div className={dashboardEqualHeightGridClass}>
      <ChartShell
        fillHeight
        title="Recent Payments"
        subtitle="Latest transactions across all manufacturers"
        headerRight={
          <Link
            href="/dashboard/payment-history"
            className="text-[12px] font-semibold text-[#27AE60] hover:underline"
          >
            View all
          </Link>
        }
      >
        {loading ? (
          <ListSkeleton />
        ) : payments.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-sm text-gray-500">No recent payments</div>
        ) : (
          <ListBody>
            {payments.map((p, i) => (
              <ListRow key={`${p.transactionId}-${i}`} index={i}>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-950/40">
                  <CreditCard className="h-4 w-4 text-violet-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {p.companyName}
                  </p>
                  <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                    {p.transactionId} · {p.paymentTypeLabel}
                    {p.paymentModeLabel ? ` · ${p.paymentModeLabel}` : ""}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                    {formatDashboardOverviewAmount(p.amount)}
                  </p>
                  <p className="text-[10px] text-gray-400">{p.date}</p>
                </div>
                <StatusPill status={p.statusLabel} variant="payment" />
              </ListRow>
            ))}
          </ListBody>
        )}
      </ChartShell>

      <ChartShell
        fillHeight
        title="Recent Applications"
        subtitle="Latest EOIs and product submissions"
        headerRight={
          <Link
            href="/dashboard/products/un-certified"
            className="text-[12px] font-semibold text-[#27AE60] hover:underline"
          >
            View all
          </Link>
        }
      >
        {loading ? (
          <ListSkeleton />
        ) : applications.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-sm text-gray-500">
            No recent applications
          </div>
        ) : (
          <ListBody>
            {applications.map((app, i) => (
              <ListRow key={`${app.eoiNo}-${i}`} index={i} className="group">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/40">
                  <FileText className="h-4 w-4 text-blue-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {app.productName}
                  </p>
                  <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                    {app.eoiNo} · {app.manufacturerName} · {app.categoryName}
                  </p>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <p className="text-[10px] text-gray-400">{app.date}</p>
                </div>
                <StatusPill status={app.statusLabel} variant="application" />
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gray-300 opacity-0 transition-opacity group-hover:opacity-100" />
              </ListRow>
            ))}
          </ListBody>
        )}
      </ChartShell>
    </div>
  );
}
