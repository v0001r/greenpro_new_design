import { useMemo, useState } from "react";
import { Download, CreditCard, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  PortalPage,
  PortalStatsGrid,
  PortalStatCard,
  PortalDataCard,
  PortalToolbar,
  PortalFiltersPanel,
  PAYMENT_STATUS_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  DATE_RANGE_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalRowActions,
  PortalActionCell,
} from "@/components/portal";
import { useListFilters } from "@/hooks/use-list-filters";

import { SEED_PAYMENTS } from "@/lib/domain-data";

const payments = SEED_PAYMENTS;

const statusVariant: Record<string, "success" | "warning" | "destructive"> = {
  Paid: "success",
  Pending: "warning",
  Overdue: "destructive",
};

function parsePaymentDate(dateStr: string): Date {
  const [day, month, year] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export const AdminPayments = () => {
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<(typeof payments)[0] | null>(null);
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
    method: "all",
    dateRange: "all",
  });

  const filtered = useMemo(
    () =>
      payments.filter((p) => {
        const matchSearch =
          p.manufacturer.toLowerCase().includes(search.toLowerCase()) ||
          p.txnId.toLowerCase().includes(search.toLowerCase());
        if (!matchSearch) return false;
        if (filters.status !== "all" && p.status !== filters.status) return false;
        if (filters.method !== "all" && p.method !== filters.method) return false;
        if (filters.dateRange !== "all") {
          const paid = parsePaymentDate(p.date);
          const now = new Date();
          const days =
            filters.dateRange === "7d"
              ? 7
              : filters.dateRange === "30d"
                ? 30
                : filters.dateRange === "90d"
                  ? 90
                  : 365;
          const cutoff = new Date(now);
          cutoff.setDate(cutoff.getDate() - days);
          if (filters.dateRange === "year") {
            if (paid.getFullYear() !== now.getFullYear()) return false;
          } else if (paid < cutoff) {
            return false;
          }
        }
        return true;
      }),
    [search, filters.status, filters.method, filters.dateRange]
  );

  const paid = payments.filter((p) => p.status === "Paid").length;
  const pending = payments.filter((p) => p.status === "Pending").length;

  return (
    <PortalPage>
      <PortalStatsGrid>
        <PortalStatCard label="Total Transactions" value={payments.length} icon={CreditCard} iconWrapperClassName="bg-[#DCFCE7]" iconClassName="text-[#15803D]" index={0} />
        <PortalStatCard label="Paid" value={paid} icon={CheckCircle2} iconWrapperClassName="bg-blue-50" iconClassName="text-blue-600" index={1} />
        <PortalStatCard label="Pending" value={pending} changePositive={false} icon={Clock} iconWrapperClassName="bg-amber-50" iconClassName="text-amber-600" index={2} />
        <PortalStatCard label="Overdue" value={payments.length - paid - pending} changePositive={false} icon={AlertCircle} iconWrapperClassName="bg-red-50" iconClassName="text-red-500" index={3} />
      </PortalStatsGrid>

      <PortalDataCard>
        <PortalToolbar
          title="Payments"
          subtitle="Payment History"
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search payments..."
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          filterFields={[
                {
                  id: "status",
                  label: "Payment status",
                  value: filters.status,
                  onChange: (v) => setFilter("status", v),
                  options: PAYMENT_STATUS_OPTIONS,
                },
                {
                  id: "method",
                  label: "Payment method",
                  value: filters.method,
                  onChange: (v) => setFilter("method", v),
                  options: PAYMENT_METHOD_OPTIONS,
                },
                {
                  id: "dateRange",
                  label: "Date range",
                  section: "When",
                  value: filters.dateRange,
                  onChange: (v) => setFilter("dateRange", v),
                  options: DATE_RANGE_OPTIONS,
                },
              ]}
          exportLabel="Export Excel"
        />
        <PortalTableWrap minWidth="900px">
          <PortalTableHead>
            {["#", "Transaction ID", "Manufacturer", "Amount", "Date", "Method", "Status", "Actions"].map((h) => (
              <PortalTableTh key={h} align={h === "Actions" || h === "Status" ? "center" : "left"}>
                {h}
              </PortalTableTh>
            ))}
          </PortalTableHead>
          <tbody>
              {filtered.map((p, i) => (
                <PortalTableRow key={p.id}>
                  <PortalTableIndexCell index={i} />
                  <td className="px-4 py-3.5 text-sm font-mono font-medium text-[#111827]">{p.txnId}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{p.manufacturer}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{p.amount}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280]">{p.date}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280]">{p.method}</td>
                  <td className="px-4 py-3.5 text-center">
                    <StatusBadge variant={statusVariant[p.status]}>{p.status}</StatusBadge>
                  </td>
                  <PortalActionCell>
                    <PortalRowActions
                      showEdit={false}
                      showDelete={false}
                      onView={() => setDetail(p)}
                    />
                  </PortalActionCell>
                </PortalTableRow>
              ))}
          </tbody>
        </PortalTableWrap>
      </PortalDataCard>

      <Dialog open={!!detail} onOpenChange={() => setDetail(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Payment Details</DialogTitle></DialogHeader>
          {detail && (
            <div className="space-y-4 py-2">
              {Object.entries({
                "Transaction ID": detail.txnId,
                Manufacturer: detail.manufacturer,
                Amount: detail.amount,
                Date: detail.date,
                Method: detail.method,
                Status: detail.status,
              }).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2 border-b border-black/[0.05] last:border-0">
                  <span className="text-sm text-[#6B7280]">{k}</span>
                  <span className="text-sm font-medium text-[#111827]">{v}</span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PortalPage>
  );
};
