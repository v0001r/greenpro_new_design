import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";
import {
  PortalPage,
  PortalDataCard,
  PortalToolbar,
  EOI_STATUS_OPTIONS,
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

const mockEOIs = Array.from({ length: 67 }, (_, i) => ({
  id: i + 1,
  eoiNumber: `EOI-2024-${String(i + 1).padStart(4, "0")}`,
  productName: ["Eco Cement Grade A", "Green Steel Bar 10mm", "Bio Plaster Mix", "Solar Panel SP-200", "LED Tube Light T8", "PVC Pipe 4inch", "Copper Wire 2.5mm", "Insulation Board R10"][i % 8],
  category: ["Cement", "Steel", "Building Materials", "Energy", "Electrical", "Plumbing", "Electrical", "Insulation"][i % 8],
  urnNumber: `URN-2024-${String(Math.floor(i / 3) + 1).padStart(4, "0")}`,
  submittedDate: `2024-${String(Math.floor(i / 5) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
  status: ["Submitted", "Under Review", "Approved", "Rejected", "Certified"][i % 5],
}));

const statusMap: Record<string, "warning" | "success" | "destructive" | "primary" | "info"> = {
  "Submitted": "info",
  "Under Review": "warning",
  "Approved": "success",
  "Rejected": "destructive",
  "Certified": "primary",
};

const eoiCategories = [...new Set(mockEOIs.map((e) => e.category))];

const VendorEOIList = () => {
  const [search, setSearch] = useState("");
  const { filters, setFilter, clearFilters, activeFilterCount } = useListFilters({
    status: "all",
    category: "all",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    return mockEOIs.filter((e) => {
      const matchSearch =
        !search ||
        e.eoiNumber.toLowerCase().includes(search.toLowerCase()) ||
        e.productName.toLowerCase().includes(search.toLowerCase());
      const matchStatus = filters.status === "all" || e.status === filters.status;
      const matchCategory = filters.category === "all" || e.category === filters.category;
      return matchSearch && matchStatus && matchCategory;
    });
  }, [search, filters.status, filters.category]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <PortalPage>
      <PortalDataCard>
        <PortalToolbar
          title="EOI List"
          subtitle="View and manage all your Expression of Interest submissions"
          searchValue={search}
          onSearchChange={(v) => { setSearch(v); setPage(1); }}
          searchPlaceholder="Search by EOI Number..."
          activeFilterCount={activeFilterCount}
          onClearFilters={() => {
            clearFilters();
            setPage(1);
          }}
          filterFields={[
                {
                  id: "status",
                  label: "EOI status",
                  value: filters.status,
                  onChange: (v) => {
                    setFilter("status", v);
                    setPage(1);
                  },
                  options: EOI_STATUS_OPTIONS,
                },
                {
                  id: "category",
                  label: "Category",
                  value: filters.category,
                  onChange: (v) => {
                    setFilter("category", v);
                    setPage(1);
                  },
                  options: buildCategoryOptions(eoiCategories),
                },
              ]}
          exportLabel="Export"
        />
        <PortalTableWrap minWidth="900px">
          <PortalTableHead>
            <PortalTableTh className="w-14">#</PortalTableTh>
            <PortalTableTh>EOI Number</PortalTableTh>
            <PortalTableTh>Product Name</PortalTableTh>
            <PortalTableTh className="hidden md:table-cell">Category</PortalTableTh>
            <PortalTableTh className="hidden lg:table-cell">URN Number</PortalTableTh>
            <PortalTableTh className="hidden sm:table-cell">Date</PortalTableTh>
            <PortalTableTh>Status</PortalTableTh>
            <PortalTableTh align="center">Action</PortalTableTh>
          </PortalTableHead>
          <tbody>
            {paged.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-16 text-center text-sm text-[#6B7280]">No EOIs found matching your criteria.</td></tr>
            ) : (
              paged.map((eoi, i) => (
                  <PortalTableRow key={eoi.id}>
                    <PortalTableIndexCell index={(page - 1) * pageSize + i} />
                    <td className="px-4 py-3.5 text-sm font-mono font-medium text-[#15803D]">{eoi.eoiNumber}</td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-[#111827]">{eoi.productName}</td>
                    <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden md:table-cell">{eoi.category}</td>
                    <td className="px-4 py-3.5 text-sm font-mono text-[#6B7280] hidden lg:table-cell">{eoi.urnNumber}</td>
                    <td className="px-4 py-3.5 text-sm text-[#6B7280] hidden sm:table-cell">{eoi.submittedDate}</td>
                    <td className="px-4 py-3.5"><StatusBadge variant={statusMap[eoi.status]}>{eoi.status}</StatusBadge></td>
                    <PortalActionCell><PortalRowActions showEdit={false} showDelete={false} /></PortalActionCell>
                  </PortalTableRow>
                ))
            )}
          </tbody>
        </PortalTableWrap>
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-black/[0.05] px-6 py-4 gap-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, filtered.length)} of {filtered.length} entries</span>
            <Select value={String(pageSize)} onValueChange={v => { setPageSize(Number(v)); setPage(1); }}>
              <SelectTrigger className="h-7 w-20 text-xs border-border/40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-8 px-3 text-xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Previous
            </Button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = page <= 3 ? i + 1 : page + i - 2;
              if (p < 1 || p > totalPages) return null;
              return (
                <Button key={p} variant={p === page ? "default" : "outline"} size="sm" className={cn("h-8 w-8 text-xs", p === page && "bg-primary text-primary-foreground")} onClick={() => setPage(p)}>
                  {p}
                </Button>
              );
            })}
            <Button variant="outline" size="sm" className="h-8 px-3 text-xs" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              Next <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </PortalDataCard>
    </PortalPage>
  );
};

export default VendorEOIList;
