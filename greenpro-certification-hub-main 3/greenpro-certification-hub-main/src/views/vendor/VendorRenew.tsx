import { useState, useMemo } from "react";
import { RefreshCw, ChevronLeft, ChevronRight, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  PortalPage,
  PortalStatsGrid,
  PortalStatCard,
  PortalDataCard,
  PortalToolbar,
  RENEWAL_STATUS_OPTIONS,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
} from "@/components/portal";
import { useListFilters } from "@/hooks/use-list-filters";

const mockProducts = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  productName: ["Eco Cement Grade A", "Green Steel Bar 10mm", "PVC Pipe 4inch", "LED Tube Light T8", "Solar Panel SP-200"][i % 5],
  urnNumber: `URN-2024-${String(i + 1).padStart(4, "0")}`,
  certificateNo: `CERT-GP-${String(i + 1).padStart(5, "0")}`,
  expiryDate: i % 3 === 0 ? "2024-06-30" : "2024-12-31",
  status: i % 3 === 0 ? "Expired" : i % 3 === 1 ? "Expiring Soon" : "Active",
}));

const statusMap: Record<string, "destructive" | "warning" | "success"> = {
  Expired: "destructive", "Expiring Soon": "warning", Active: "success",
};

const VendorRenew = () => {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
  });
  const pageSize = 10;

  const filtered = useMemo(
    () =>
      mockProducts.filter((p) => {
        const matchSearch =
          !search ||
          p.productName.toLowerCase().includes(search.toLowerCase()) ||
          p.urnNumber.toLowerCase().includes(search.toLowerCase());
        const matchFilter = filters.status === "all" || p.status === filters.status;
        return matchSearch && matchFilter;
      }),
    [search, filters.status]
  );

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSelect = (id: number) => setSelected(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  const toggleAll = () => setSelected(prev => prev.length === paged.length ? [] : paged.map(p => p.id));

  const handleRenew = () => {
    if (selected.length === 0) {
      toast({ title: "Please select products to renew", variant: "destructive" });
      return;
    }
    toast({ title: `Renewal initiated for ${selected.length} product(s)` });
    setSelected([]);
  };

  return (
    <PortalPage>
      <PortalStatsGrid className="sm:grid-cols-3">
        <PortalStatCard label="Expired" value={mockProducts.filter(p => p.status === "Expired").length} changePositive={false} icon={AlertTriangle} iconWrapperClassName="bg-red-50" iconClassName="text-red-500" index={0} />
        <PortalStatCard label="Expiring Soon" value={mockProducts.filter(p => p.status === "Expiring Soon").length} icon={RefreshCw} iconWrapperClassName="bg-amber-50" iconClassName="text-amber-600" index={1} />
        <PortalStatCard label="Active" value={mockProducts.filter(p => p.status === "Active").length} icon={CheckCircle2} iconWrapperClassName="bg-[#DCFCE7]" iconClassName="text-[#15803D]" index={2} />
      </PortalStatsGrid>

      <PortalDataCard>
        <PortalToolbar
          title="Renew Certification"
          subtitle="Renew expired or expiring certifications for your products"
          searchValue={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          searchPlaceholder="Search by product or URN..."
          showExport={false}
          activeFilterCount={activeFilterCount}
          onClearFilters={() => {
            clearFilters();
            setPage(1);
          }}
          filterFields={[
                {
                  id: "status",
                  label: "Certificate status",
                  value: filters.status,
                  onChange: (v) => {
                    setFilter("status", v);
                    setPage(1);
                  },
                  options: RENEWAL_STATUS_OPTIONS,
                },
              ]}
          afterAdd={
            <Button className="h-10 gap-2 rounded-xl px-5 font-semibold bg-[#15803D] hover:bg-[#166534]" onClick={handleRenew} disabled={selected.length === 0}>
              <RefreshCw className="h-4 w-4" /> Renew Selected ({selected.length})
            </Button>
          }
        />
        <PortalTableWrap minWidth="800px">
          <PortalTableHead>
            <PortalTableTh className="w-12"><Checkbox checked={selected.length === paged.length && paged.length > 0} onCheckedChange={toggleAll} /></PortalTableTh>
            <PortalTableTh>Product Name</PortalTableTh>
            <PortalTableTh className="hidden md:table-cell">URN Number</PortalTableTh>
            <PortalTableTh className="hidden lg:table-cell">Certificate No</PortalTableTh>
            <PortalTableTh className="hidden sm:table-cell">Expiry Date</PortalTableTh>
            <PortalTableTh>Status</PortalTableTh>
          </PortalTableHead>
          <tbody>
              {paged.map((p, i) => (
                <PortalTableRow key={p.id} className={selected.includes(p.id) ? "bg-[#F0FDF4]/60" : undefined}>
                  <td className="px-4 py-3.5"><Checkbox checked={selected.includes(p.id)} onCheckedChange={() => toggleSelect(p.id)} /></td>
                  <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{p.productName}</td>
                  <td className="px-4 py-3.5 text-sm font-mono text-[#15803D] hidden md:table-cell">{p.urnNumber}</td>
                  <td className="px-4 py-3.5 text-sm font-mono text-[#6B7280] hidden lg:table-cell">{p.certificateNo}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden sm:table-cell">{p.expiryDate}</td>
                  <td className="px-4 py-3.5"><StatusBadge variant={statusMap[p.status]}>{p.status}</StatusBadge></td>
                </PortalTableRow>
              ))}
          </tbody>
        </PortalTableWrap>
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-black/[0.05] px-6 py-4 gap-3">
          <span className="text-sm text-[#6B7280]">Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-9 rounded-full border-black/[0.08] px-3 text-xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-3.5 w-3.5 mr-1" /> Previous</Button>
            <Button variant="outline" size="sm" className="h-9 rounded-full border-black/[0.08] px-3 text-xs" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next <ChevronRight className="h-3.5 w-3.5 ml-1" /></Button>
          </div>
        </div>
      </PortalDataCard>
    </PortalPage>
  );
};

export default VendorRenew;
