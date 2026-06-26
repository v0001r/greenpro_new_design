"use client";

import { useMemo } from "react";
import { Info, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { VendorProgressTracking } from "@/components/dashboard/VendorProgressTracking";
import { VendorStatusTrackingCards } from "@/components/dashboard/VendorStatusTrackingCards";
import type { DashboardData } from "@/services/vendor.service";
import type {
  ApplicationRow,
  ApplicationsAndUrnsResponse,
} from "@/lib/vendorDashboardApplications";
import { overallBadgeClass } from "@/lib/vendorDashboardApplications";

const ChartCard = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) => (
  <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
    <div className="mb-1 flex items-center gap-2">
      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-900">{title}</h3>
      <Info className="h-3.5 w-3.5 text-gray-400" />
    </div>
    {subtitle ? <p className="mb-4 text-xs text-gray-500">{subtitle}</p> : <div className="mb-4" />}
    {children}
  </div>
);

type TableRow = {
  id: string;
  s_no: number;
  urnNo: string;
  eoiNo: string;
  productName: string;
  productApproval: string;
  siteVisit: string;
  certification: string;
  overall: string;
  overallVariant: ApplicationRow["overall_variant"];
};

function collectUrnOptions(data: DashboardData | null, activeLabel: string | null): string[] {
  const set = new Set<string>();
  for (const u of data?.latestUrn ?? []) {
    const n = String(u.urn_no ?? "").trim();
    if (n) set.add(n);
  }
  if (activeLabel) set.add(activeLabel);
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export default function VendorDashboard({
  data,
  applications,
  loading = false,
  applicationsLoading = false,
  activeUrn,
  onActiveUrnChange,
  search,
  onSearchChange,
  page,
  onPageChange,
}: {
  data: DashboardData | null;
  applications: ApplicationsAndUrnsResponse | null;
  loading?: boolean;
  applicationsLoading?: boolean;
  activeUrn?: string;
  onActiveUrnChange?: (urn: string | undefined) => void;
  search: string;
  onSearchChange: (value: string) => void;
  page: number;
  onPageChange: (page: number) => void;
}) {
  const displayUrn =
    applications?.urn_no?.trim() ||
    data?.progressTracking?.urnNo?.trim() ||
    activeUrn?.trim() ||
    null;

  const urnOptions = useMemo(
    () => collectUrnOptions(data, displayUrn),
    [data, displayUrn]
  );

  const selectValue = activeUrn?.trim() || displayUrn || "";

  const upcomingVisits = data?.upcomingEventsCount?.upcoming_events_count ?? 0;

  const statusDonut = useMemo(() => {
    const buckets: Record<string, { count: number; variant: string }> = {};
    for (const row of applications?.rows ?? []) {
      const key = row.overall;
      if (!buckets[key]) {
        buckets[key] = { count: 0, variant: row.overall_variant };
      }
      buckets[key].count += 1;
    }
    const variantColor: Record<string, string> = {
      pending: "hsl(45, 80%, 55%)",
      certified: "hsl(142, 72%, 29%)",
      rejected: "hsl(0, 84%, 60%)",
    };
    const entries = Object.entries(buckets);
    if (!entries.length) {
      return [{ name: "No data", value: 1, color: "hsl(220, 13%, 91%)" }];
    }
    return entries.map(([name, { count, variant }]) => ({
      name,
      value: count,
      color: variantColor[variant] || "hsl(220, 9%, 60%)",
    }));
  }, [applications?.rows]);

  const tableRows: TableRow[] = useMemo(
    () =>
      (applications?.rows ?? []).map((row) => ({
        id: `${row.product_id}-${row.eoi_no}`,
        s_no: row.s_no,
        urnNo: row.urn_no?.trim() || "—",
        eoiNo: row.eoi_no,
        productName: row.product_name,
        productApproval: row.product_approval,
        siteVisit: row.site_visit?.trim() || "—",
        certification: row.certification,
        overall: row.overall,
        overallVariant: row.overall_variant,
      })),
    [applications?.rows]
  );

  const columns: DataTableColumn<TableRow>[] = useMemo(
    () => [
      {
        header: "#",
        accessor: "s_no",
        widthClassName: "w-12",
        headerClassName: "uppercase tracking-wider",
        cellClassName: "text-gray-500",
      },
      { header: "URN No", accessor: "urnNo", widthClassName: "w-44", sortable: true },
      { header: "EOI", accessor: "eoiNo", widthClassName: "w-36", sortable: true },
      {
        header: "Product name",
        accessor: "productName",
        widthClassName: "min-w-[150px]",
        sortable: true,
        render: (v) => <span className="block truncate font-semibold text-gray-800">{String(v ?? "")}</span>,
      },
      { header: "Product approval", accessor: "productApproval", widthClassName: "w-36" },
      { header: "Site visit", accessor: "siteVisit", widthClassName: "w-28", cellClassName: "text-gray-600" },
      { header: "Certification", accessor: "certification", widthClassName: "w-36" },
      {
        header: "Overall",
        accessor: "overall",
        widthClassName: "w-36",
        align: "center",
        headerClassName: "text-center",
        render: (_v, row) => (
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
              overallBadgeClass[row.overallVariant] ?? overallBadgeClass.pending
            }`}
          >
            {row.overall}
          </span>
        ),
      },
    ],
    []
  );

  const totalCount = applications?.totalCount ?? 0;
  const totalPages = Math.max(1, applications?.totalPages ?? 1);
  const currentPage = applications?.currentPage ?? page;
  const canPrev = currentPage > 1;
  const canNext = currentPage < totalPages;

  const emptyUrn = !displayUrn && !loading;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Dashboard"
        description="Track certification progress and products for one URN batch at a time"
      />

      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Active URN</p>
          <p className="mt-1 text-sm font-mono font-medium text-[#15803D]">
            {displayUrn ?? (loading ? "Loading…" : "No certification batch yet")}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Progress and the table below use the same URN. Change the batch to view another certification.
          </p>
        </div>
        {onActiveUrnChange && urnOptions.length > 0 ? (
          <div className="w-full sm:max-w-sm">
            <label htmlFor="vendor-dashboard-urn" className="mb-1 block text-xs font-medium text-gray-600">
              URN batch
            </label>
            <select
              id="vendor-dashboard-urn"
              value={selectValue}
              onChange={(e) => {
                const v = e.target.value.trim();
                if (v) onActiveUrnChange(v);
              }}
              className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D]"
            >
              {urnOptions.map((urn) => (
                <option key={urn} value={urn}>
                  {urn}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <VendorStatusTrackingCards
        rows={applications?.rows ?? []}
        loading={applicationsLoading && !applications}
        upcomingVisits={upcomingVisits}
      />

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#15803D]">Progress &amp; status</h2>
        {emptyUrn ? (
          <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-600">
            No certification batch yet. Register a product to get a URN.
          </div>
        ) : (
          <VendorProgressTracking
            tracking={data?.progressTracking ?? null}
            loading={loading}
            statusBreakdown={
              <ChartCard
                title="Status breakdown"
                subtitle="Overall status for products on this page (current URN batch)."
              >
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={statusDonut}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      dataKey="value"
                      paddingAngle={2}
                    >
                      {statusDonut.map((e, i) => (
                        <Cell key={i} fill={e.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "white",
                        border: "1px solid hsl(220,13%,91%)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </ChartCard>
            }
          />
        )}
      </section>

      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#15803D]">Applications &amp; URNs</h2>
            <p className="text-sm text-gray-600">
              {totalCount} row{totalCount === 1 ? "" : "s"} match your filters
              {displayUrn ? (
                <>
                  {" "}
                  · <span className="font-mono text-xs">{displayUrn}</span>
                </>
              ) : null}
            </p>
          </div>
          <div className="relative w-full shrink-0 sm:w-[min(100%,360px)] lg:w-[360px]">
            <Search
              size={18}
              className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
                search.trim().length > 0 ? "text-[#166534]" : "text-gray-500"
              }`}
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by EOI or product name"
              className={`h-10 w-full rounded-lg border pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-gray-400 ${
                search.trim().length > 0
                  ? "border-[#15803D] bg-[#DCFCE7] text-[#166534] focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D]/40"
                  : "border-gray-200 bg-white text-gray-800 focus:border-gray-300 focus:ring-1 focus:ring-gray-300"
              }`}
              aria-label="Search by EOI or product name"
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <DataTable
            columns={columns}
            data={tableRows}
            getRowKey={(r) => r.id}
            loading={applicationsLoading}
            emptyLabel={
              emptyUrn
                ? "No certification batch yet. Register a product to get a URN."
                : "No products found for this URN. Try another search or URN batch."
            }
            tableClassName="min-w-[1140px]"
            headerRowClassName="border-b border-black bg-gray-50"
          />
        </div>

        {totalCount > 0 ? (
          <div className="flex items-center justify-between border-t border-gray-100 pt-3">
            <p className="text-xs text-gray-500">
              Page {currentPage} of {totalPages} · {totalCount} total
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!canPrev || applicationsLoading}
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                className="rounded-md border border-gray-200 p-1.5 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-3.5 w-3.5 text-gray-500" />
              </button>
              <button
                type="button"
                disabled={!canNext || applicationsLoading}
                onClick={() => onPageChange(currentPage + 1)}
                className="rounded-md border border-gray-200 p-1.5 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Next page"
              >
                <ChevronRight className="h-3.5 w-3.5 text-gray-500" />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
