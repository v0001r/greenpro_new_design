import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, CreditCard, IndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";
import {
  PortalPage,
  PortalStatsGrid,
  PortalStatCard,
  PortalDataCard,
  PortalToolbar,
  PAYMENT_STATUS_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalActionCell,
  PortalRowActions,
} from "@/components/portal";
import { useListFilters } from "@/hooks/use-list-filters";

const mockPayments = Array.from({ length: 35 }, (_, i) => ({
  id: i + 1,
  invoiceNo: `INV-2024-${String(i + 1).padStart(4, "0")}`,
  description: ["Registration Fee", "Certification Fee", "Renewal Fee", "Site Visit Fee", "Testing Fee"][i % 5],
  amount: [25000, 50000, 15000, 10000, 35000][i % 5],
  date: `2024-${String(Math.floor(i / 3) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
  status: ["Paid", "Pending", "Overdue", "Paid", "Paid"][i % 5],
  method: ["UPI", "Bank Transfer", "Credit Card", "UPI", "Bank Transfer"][i % 5],
}));

const statusMap: Record<string, "success" | "warning" | "destructive"> = {
  Paid: "success", Pending: "warning", Overdue: "destructive",
};

const VendorPayments = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
    method: "all",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(
    () =>
      mockPayments.filter(
        (p) =>
          (!search ||
            p.invoiceNo.toLowerCase().includes(search.toLowerCase()) ||
            p.description.toLowerCase().includes(search.toLowerCase())) &&
          (filters.status === "all" || p.status === filters.status) &&
          (filters.method === "all" || p.method === filters.method)
      ),
    [search, filters.status, filters.method]
  );

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const totalPaid = mockPayments.filter(p => p.status === "Paid").reduce((s, p) => s + p.amount, 0);
  const totalPending = mockPayments.filter(p => p.status !== "Paid").reduce((s, p) => s + p.amount, 0);

  return (
    <PortalPage>
      <PortalStatsGrid className="sm:grid-cols-3">
        <PortalStatCard label="Total Paid" value={`₹${totalPaid.toLocaleString()}`} icon={IndianRupee} iconWrapperClassName="bg-[#DCFCE7]" iconClassName="text-[#15803D]" index={0} />
        <PortalStatCard label="Pending Amount" value={`₹${totalPending.toLocaleString()}`} changePositive={false} icon={CreditCard} iconWrapperClassName="bg-amber-50" iconClassName="text-amber-600" index={1} />
        <PortalStatCard label="Total Transactions" value={mockPayments.length} icon={CreditCard} iconWrapperClassName="bg-blue-50" iconClassName="text-blue-600" index={2} />
      </PortalStatsGrid>

      <PortalDataCard>
        <PortalToolbar
          title="Payment History"
          subtitle="View all your payment transactions and invoices"
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search by invoice number..."
          activeFilterCount={activeFilterCount}
          onClearFilters={() => {
            clearFilters();
            setPage(1);
          }}
          filterFields={[
                {
                  id: "status",
                  label: "Payment status",
                  value: filters.status,
                  onChange: (v) => {
                    setFilter("status", v);
                    setPage(1);
                  },
                  options: PAYMENT_STATUS_OPTIONS,
                },
                {
                  id: "method",
                  label: "Payment method",
                  value: filters.method,
                  onChange: (v) => {
                    setFilter("method", v);
                    setPage(1);
                  },
                  options: PAYMENT_METHOD_OPTIONS,
                },
              ]}
          exportLabel="Export"
        />
        <PortalTableWrap minWidth="800px">
          <PortalTableHead>
            <PortalTableTh className="w-14">#</PortalTableTh>
            <PortalTableTh>Invoice No</PortalTableTh>
            <PortalTableTh>Description</PortalTableTh>
            <PortalTableTh align="right">Amount</PortalTableTh>
            <PortalTableTh className="hidden sm:table-cell">Date</PortalTableTh>
            <PortalTableTh className="hidden md:table-cell">Method</PortalTableTh>
            <PortalTableTh>Status</PortalTableTh>
            <PortalTableTh align="center">Action</PortalTableTh>
          </PortalTableHead>
          <tbody>
              {paged.map((p, i) => (
                <PortalTableRow key={p.id}>
                  <PortalTableIndexCell index={(page - 1) * pageSize + i} />
                  <td className="px-4 py-3.5 text-sm font-mono font-medium text-[#15803D]">{p.invoiceNo}</td>
                  <td className="px-4 py-3.5 text-sm text-[#111827]">{p.description}</td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-[#111827] text-right">₹{p.amount.toLocaleString()}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden sm:table-cell">{p.date}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden md:table-cell">{p.method}</td>
                  <td className="px-4 py-3.5"><StatusBadge variant={statusMap[p.status]}>{p.status}</StatusBadge></td>
                  <PortalActionCell><PortalRowActions showEdit={false} showDelete={false} /></PortalActionCell>
                </PortalTableRow>
              ))}
          </tbody>
        </PortalTableWrap>
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-black/[0.05] px-6 py-4 gap-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}</span>
            <Select value={String(pageSize)} onValueChange={v => { setPageSize(Number(v)); setPage(1); }}>
              <SelectTrigger className="h-7 w-20 text-xs border-border/40"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="10">10</SelectItem><SelectItem value="25">25</SelectItem><SelectItem value="50">50</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-8 px-3 text-xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-3.5 w-3.5 mr-1" /> Previous</Button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pg = page <= 3 ? i + 1 : page + i - 2;
              if (pg < 1 || pg > totalPages) return null;
              return <Button key={pg} variant={pg === page ? "default" : "outline"} size="sm" className={cn("h-8 w-8 text-xs", pg === page && "bg-primary text-primary-foreground")} onClick={() => setPage(pg)}>{pg}</Button>;
            })}
            <Button variant="outline" size="sm" className="h-8 px-3 text-xs" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next <ChevronRight className="h-3.5 w-3.5 ml-1" /></Button>
          </div>
        </div>
      </PortalDataCard>
    </PortalPage>
  );
};

export default VendorPayments;
