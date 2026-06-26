import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recentRecords } from "./dashboard-data";
import { DashboardChartCard } from "./dashboard-chart-card";
import { portalIos } from "@/lib/portal-ui-classes";
import { cn } from "@/lib/utils";

const statusStyles: Record<string, string> = {
  Active: "bg-[#DCFCE7] text-[#166534]",
  Pending: "bg-[#FFF4E5] text-[#C93400]",
  Completed: "bg-[#E8F4FF] text-[#007AFF]",
  Overdue: "bg-[#FFEBEE] text-[#C62828]",
};

export function DashboardProjectsTable() {
  const [search, setSearch] = useState("");

  const filtered = recentRecords.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardChartCard
      title="Recent product reviews"
      subtitle="Certification and EOI applications needing attention"
      className="lg:col-span-2"
      filters={
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8E93]" />
            <input
              type="search"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 w-36 rounded-lg border border-black/[0.08] bg-[#F2F2F7] pl-8 pr-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25"
            />
          </div>
          <Button type="button" variant="ghost" className={cn(portalIos.btnToolbar, "h-8 gap-1 px-2.5 text-[13px]")}>
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
        </div>
      }
    >
      <div className="overflow-x-auto -mx-1">
        <table className="portal-table w-full min-w-[480px]">
          <thead>
            <tr>
              {["Project", "Status", "Date", "Value"].map((h) => (
                <th
                  key={h}
                  className="px-3 py-2.5 text-left text-[12px] font-semibold text-[#8E8E93]"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr
                key={r.id}
                className="border-t border-black/[0.04] transition-colors hover:bg-[#F2F2F7]/60"
              >
                <td className="px-3 py-3">
                  <p className="text-[14px] font-semibold text-[#1C1C1E]">{r.name}</p>
                  <p className="text-[12px] text-[#8E8E93]">
                    {r.id} · {r.category}
                  </p>
                </td>
                <td className="px-3 py-3">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
                      statusStyles[r.status] ?? "bg-[#F2F2F7] text-[#8E8E93]"
                    )}
                  >
                    {r.status}
                  </span>
                </td>
                <td className="px-3 py-3 text-[13px] text-[#8E8E93]">{r.date}</td>
                <td className="px-3 py-3 text-[14px] font-semibold tabular-nums text-[#1C1C1E]">
                  {r.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3">
        <p className="text-[12px] text-[#8E8E93]">
          Showing {filtered.length} of {recentRecords.length}
        </p>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-lg" disabled>
            <ChevronLeft className="h-4 w-4 text-[#8E8E93]" />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
            <ChevronRight className="h-4 w-4 text-[#8E8E93]" />
          </Button>
        </div>
      </div>
    </DashboardChartCard>
  );
}
