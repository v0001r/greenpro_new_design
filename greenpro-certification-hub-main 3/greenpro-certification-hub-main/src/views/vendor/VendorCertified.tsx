import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Award, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";
import {
  PortalPage,
  PortalStatsGrid,
  PortalStatCard,
  PortalDataCard,
  PortalToolbar,
  PRODUCT_CERT_STATUS_OPTIONS,
  buildCategoryOptions,
  PortalTableWrap,
  PortalTableHead,
  PortalTableTh,
  PortalTableRow,
  PortalTableIndexCell,
  PortalActionCell,
  PortalRowActions,
} from "@/components/portal";
import { useListFilters } from "@/hooks/use-list-filters";

const mockCertified = Array.from({ length: 38 }, (_, i) => ({
  id: i + 1,
  productName: ["Eco Cement Grade A", "Green Steel Bar 10mm", "PVC Pipe 4inch", "LED Tube Light T8", "Solar Panel SP-200", "Copper Wire 2.5mm", "Insulation Board R10", "Bio Plaster Mix"][i % 8],
  urnNumber: `URN-2024-${String(i + 1).padStart(4, "0")}`,
  certificateNo: `CERT-GP-${String(i + 1).padStart(5, "0")}`,
  category: ["Cement", "Steel", "Plumbing", "Electrical", "Energy", "Electrical", "Insulation", "Building Materials"][i % 8],
  certifiedDate: `2024-${String(Math.floor(i / 4) + 1).padStart(2, "0")}-15`,
  expiryDate: `2025-12-31`,
  status: i % 10 === 9 ? "Expiring Soon" : "Active",
}));

const statusMap: Record<string, "success" | "warning"> = {
  Active: "success", "Expiring Soon": "warning",
};

const certifiedCategories = [...new Set(mockCertified.map((c) => c.category))];

const VendorCertified = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
    category: "all",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(
    () =>
      mockCertified.filter(
        (p) =>
          (!search ||
            p.productName.toLowerCase().includes(search.toLowerCase()) ||
            p.certificateNo.toLowerCase().includes(search.toLowerCase())) &&
          (filters.status === "all" || p.status === filters.status) &&
          (filters.category === "all" || p.category === filters.category)
      ),
    [search, filters.status, filters.category]
  );

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <PortalPage>
      <PortalStatsGrid className="sm:grid-cols-3">
        <PortalStatCard label="Total Certified" value={mockCertified.length} icon={Award} iconWrapperClassName="bg-[#DCFCE7]" iconClassName="text-[#15803D]" index={0} />
        <PortalStatCard label="Active" value={mockCertified.filter(c => c.status === "Active").length} icon={Award} iconWrapperClassName="bg-blue-50" iconClassName="text-blue-600" index={1} />
        <PortalStatCard label="Expiring Soon" value={mockCertified.filter(c => c.status === "Expiring Soon").length} changePositive={false} icon={Calendar} iconWrapperClassName="bg-amber-50" iconClassName="text-amber-600" index={2} />
      </PortalStatsGrid>

      <PortalDataCard>
        <PortalToolbar
          title="Certified Products"
          subtitle="View and download certificates for your approved products"
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search by product or certificate number..."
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
                  options: PRODUCT_CERT_STATUS_OPTIONS.filter(
                    (o) => o.value !== "Expired"
                  ),
                },
                {
                  id: "category",
                  label: "Category",
                  value: filters.category,
                  onChange: (v) => {
                    setFilter("category", v);
                    setPage(1);
                  },
                  options: buildCategoryOptions(certifiedCategories),
                },
              ]}
          exportLabel="Export"
        />
        <PortalTableWrap minWidth="900px">
          <PortalTableHead>
            <PortalTableTh className="w-14">#</PortalTableTh>
            <PortalTableTh>Product Name</PortalTableTh>
            <PortalTableTh className="hidden md:table-cell">Certificate No</PortalTableTh>
            <PortalTableTh className="hidden lg:table-cell">Category</PortalTableTh>
            <PortalTableTh className="hidden sm:table-cell">Certified Date</PortalTableTh>
            <PortalTableTh className="hidden sm:table-cell">Expiry Date</PortalTableTh>
            <PortalTableTh>Status</PortalTableTh>
            <PortalTableTh align="center">Actions</PortalTableTh>
          </PortalTableHead>
          <tbody>
              {paged.map((c, i) => (
                <PortalTableRow key={c.id}>
                  <PortalTableIndexCell index={(page - 1) * pageSize + i} />
                  <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{c.productName}</td>
                  <td className="px-4 py-3.5 text-sm font-mono text-[#15803D] hidden md:table-cell">{c.certificateNo}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden lg:table-cell">{c.category}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden sm:table-cell">{c.certifiedDate}</td>
                  <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden sm:table-cell">{c.expiryDate}</td>
                  <td className="px-4 py-3.5"><StatusBadge variant={statusMap[c.status]}>{c.status}</StatusBadge></td>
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
            <Button variant="outline" size="sm" className="h-8 px-3 text-xs" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next <ChevronRight className="h-3.5 w-3.5 ml-1" /></Button>
          </div>
        </div>
      </PortalDataCard>
    </PortalPage>
  );
};

export default VendorCertified;
