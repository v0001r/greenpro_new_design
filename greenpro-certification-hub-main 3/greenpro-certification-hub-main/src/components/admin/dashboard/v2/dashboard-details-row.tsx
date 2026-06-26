"use client";

import { Link } from "@/components/Link";
import { ArrowRight, CreditCard, FileText } from "lucide-react";
import { motion } from "framer-motion";
import { ChartShell } from "./chart-shell";
import { useDashboardData } from "./dashboard-data-provider";
import { equalHeightGridClass, LIST_BODY_MIN_HEIGHT, LIST_MAX_ROWS } from "./dashboard-layout";
import { cn } from "@/lib/utils";

const statusColors: Record<string, string> = {
  Paid: "bg-emerald-100 text-emerald-700",
  Pending: "bg-amber-100 text-amber-700",
  Overdue: "bg-red-100 text-red-700",
  Submitted: "bg-blue-100 text-blue-700",
  Certified: "bg-emerald-100 text-emerald-700",
  Rejected: "bg-red-100 text-red-700",
  Verified: "bg-emerald-100 text-emerald-700",
  Unverified: "bg-gray-100 text-gray-700",
  "Expiring Soon": "bg-amber-100 text-amber-700",
  Expired: "bg-red-100 text-red-700",
};

function StatusPill({ status }: { status: string }) {
  return (
    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold", statusColors[status] ?? "bg-gray-100 text-gray-600")}>
      {status}
    </span>
  );
}

function ListBody({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex flex-1 flex-col overflow-hidden"
      style={{ minHeight: LIST_BODY_MIN_HEIGHT }}
    >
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

export function DashboardDetailsRow() {
  const { recentPayments, recentApplications } = useDashboardData();
  const payments = recentPayments.slice(0, LIST_MAX_ROWS);
  const applications = recentApplications.slice(0, LIST_MAX_ROWS);

  return (
    <div className={equalHeightGridClass}>
      <ChartShell
        fillHeight
        title="Recent Payments"
        subtitle="Latest transactions across all manufacturers"
        headerRight={
          <Link href="/admin/payments" className="text-[12px] font-semibold text-[#27AE60] hover:underline">
            View all
          </Link>
        }
      >
        <ListBody>
          {payments.map((p, i) => (
            <ListRow key={p.id} index={i}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50">
                <CreditCard className="h-4 w-4 text-violet-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900">{p.manufacturer}</p>
                <p className="truncate text-[11px] text-gray-500">
                  {p.txnId} · {p.type} · {p.method}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-bold text-gray-900">{p.amount}</p>
                <p className="text-[10px] text-gray-400">{p.date}</p>
              </div>
              <StatusPill status={p.status} />
            </ListRow>
          ))}
        </ListBody>
      </ChartShell>

      <ChartShell
        fillHeight
        title="Recent Applications"
        subtitle="Latest EOIs and product submissions"
        headerRight={
          <Link href="/admin/products?tab=uncertified" className="text-[12px] font-semibold text-[#27AE60] hover:underline">
            View all
          </Link>
        }
      >
        <ListBody>
          {applications.map((app, i) => (
            <ListRow key={`${app.eoiNumber}-${i}`} index={i} className="group">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                <FileText className="h-4 w-4 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900">{app.product}</p>
                <p className="truncate text-[11px] text-gray-500">
                  {app.eoiNumber} · {app.manufacturer} · {app.category}
                </p>
              </div>
              <div className="hidden shrink-0 text-right sm:block">
                <p className="text-[10px] text-gray-400">{app.date}</p>
              </div>
              <StatusPill status={app.status} />
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gray-300 opacity-0 transition-opacity group-hover:opacity-100" />
            </ListRow>
          ))}
        </ListBody>
      </ChartShell>
    </div>
  );
}
