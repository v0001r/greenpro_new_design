"use client";

import { Fragment } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, Eye, Play, Search } from "lucide-react";
import { StatusPill } from "@/components/portal-shell";
import { ListPagination } from "@/components/ui/ListPagination";
import { cn } from "@/lib/cn";
import { ds } from "@/lib/design-system/tokens";
import { motion } from "@/lib/motion";
import type { EOIListUrnGroup, EOIProduct } from "@/services/product.service";
import {
  eoiStatusVariant,
  getClientNameFromProduct,
  getManufacturingUnitsCount,
  resolveUrnDisplayStatus,
  urnStatusVariant,
  vendorUrnKey,
} from "@/lib/vendorEoiHierarchyUtils";
import { vendorRoute } from "@/lib/publicPath";

const EOI_PER_PAGE = 5;

const TWO_LINE_CELL_TEXT_CLASS =
  "block min-w-0 overflow-hidden text-ellipsis whitespace-normal break-words leading-snug [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] [overflow-wrap:anywhere]";

const URN_TABLE_HEADERS = [
  { key: "urn", label: "URN", align: "left" as const },
  { key: "totalEoi", label: "Total EOI", align: "right" as const },
  { key: "status", label: "Status", align: "center" as const },
  { key: "created", label: "Created date", align: "left" as const },
  { key: "actions", label: "Actions", align: "right" as const },
];

const EOI_TABLE_HEADERS = [
  { key: "eoiNo", label: "EOI no", align: "left" as const },
  { key: "product", label: "Product name", align: "left" as const },
  { key: "category", label: "Category", align: "left" as const },
  { key: "date", label: "Date", align: "left" as const },
  { key: "units", label: "Units", align: "right" as const },
  { key: "status", label: "Status", align: "center" as const },
  { key: "actions", label: "Actions", align: "right" as const },
];

type StatusInfo = { label: string; color: string };

type StatusPillTone = "neutral" | "pending" | "success" | "info" | "destructive";

function statusPillTone(status: string): StatusPillTone {
  const variant = urnStatusVariant[status] ?? eoiStatusVariant[status];
  switch (variant) {
    case "warning":
      return "pending";
    case "success":
      return "success";
    case "destructive":
      return "destructive";
    default:
      return "neutral";
  }
}

function HubStatusPill({ status }: { status: string }) {
  return <StatusPill tone={statusPillTone(status)}>{status}</StatusPill>;
}

type Props = {
  urns: EOIListUrnGroup[];
  listLoading?: boolean;
  expandedUrnKey: string | null;
  eoiSearch: Record<string, string>;
  eoiPages: Record<string, number>;
  onToggleUrn: (urn: string) => void;
  onEoiSearchChange: (urnKey: string, value: string) => void;
  onEoiPageChange: (urnKey: string, page: number) => void;
  onView: (product: EOIProduct, urn: string) => void;
  getEOINumber: (p: EOIProduct) => string;
  getCategoryName: (p: EOIProduct) => string;
  formatDate: (d: string) => string;
  getDateField: (p: EOIProduct) => string;
  getStatusInfo: (status: number) => StatusInfo;
  getProductStatus: (p: EOIProduct) => number;
  emptyMessage?: string;
};

function EoiListPanel({
  urn,
  eoiSearch,
  eoiPages,
  onEoiSearchChange,
  onEoiPageChange,
  onView,
  getEOINumber,
  getCategoryName,
  formatDate,
  getDateField,
  getStatusInfo,
  getProductStatus,
}: {
  urn: EOIListUrnGroup;
  eoiSearch: Record<string, string>;
  eoiPages: Record<string, number>;
  onEoiSearchChange: (urnKey: string, value: string) => void;
  onEoiPageChange: (urnKey: string, page: number) => void;
  onView: (product: EOIProduct, urn: string) => void;
  getEOINumber: (p: EOIProduct) => string;
  getCategoryName: (p: EOIProduct) => string;
  formatDate: (d: string) => string;
  getDateField: (p: EOIProduct) => string;
  getStatusInfo: (status: number) => StatusInfo;
  getProductStatus: (p: EOIProduct) => number;
}) {
  const urnKey = vendorUrnKey(urn.urn);
  const q = (eoiSearch[urnKey] || "").toLowerCase();
  const filteredEois = q
    ? urn.eois.filter(
        (e) =>
          getEOINumber(e).toLowerCase().includes(q) ||
          getClientNameFromProduct(e).toLowerCase().includes(q) ||
          (e.productName || "").toLowerCase().includes(q) ||
          getCategoryName(e).toLowerCase().includes(q)
      )
    : urn.eois;
  const eoiPage = eoiPages[urnKey] || 1;
  const eoiTotalPages = Math.max(1, Math.ceil(filteredEois.length / EOI_PER_PAGE));
  const safePage = Math.min(eoiPage, eoiTotalPages);
  const paginatedEois = filteredEois.slice((safePage - 1) * EOI_PER_PAGE, safePage * EOI_PER_PAGE);

  return (
    <div
      className={cn(
        "border-l-[3px] border-primary px-4 py-4",
        motion.expandPanel
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[200px] max-w-sm flex-1" role="search">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            value={eoiSearch[urnKey] || ""}
            onChange={(e) => onEoiSearchChange(urnKey, e.target.value)}
            placeholder="Search EOIs..."
            aria-label="Search EOIs"
            className={cn(motion.input, "pl-9")}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{urn.eois.length}</span> EOI
          {urn.eois.length === 1 ? "" : "s"} under this URN
        </p>
      </div>

      <div className="w-full min-w-0 rounded-lg border border-border-subtle bg-surface">
        <div className={ds.table.scroll}>
          <table className={ds.table.table} style={{ minWidth: "760px" }}>
            <thead>
              <tr className={ds.table.headerRow}>
                {EOI_TABLE_HEADERS.map((h) => (
                  <th
                    key={h.key}
                    className={
                      h.align === "right"
                        ? ds.table.headRight
                        : h.align === "center"
                          ? ds.table.headCenter
                          : ds.table.head
                    }
                  >
                    {h.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginatedEois.length === 0 ? (
                <tr>
                  <td colSpan={7} className={ds.table.empty}>
                    No EOIs match your search.
                  </td>
                </tr>
              ) : (
                paginatedEois.map((eoi, eIdx) => {
                  const statusLabel = getStatusInfo(getProductStatus(eoi)).label;
                  return (
                    <tr
                      key={`eoi-${urnKey}-${eIdx}-${eoi._id || getEOINumber(eoi)}`}
                      className={motion.tableRow}
                    >
                      <td className={cn(ds.table.cell, "font-mono font-medium")}>
                        {getEOINumber(eoi)}
                      </td>
                      <td className={cn(ds.table.cell, "max-w-md font-medium")}>
                        <span className={TWO_LINE_CELL_TEXT_CLASS} title={eoi.productName || "—"}>
                          {eoi.productName || "—"}
                        </span>
                      </td>
                      <td className={ds.table.cellMuted}>
                        <span className={TWO_LINE_CELL_TEXT_CLASS} title={getCategoryName(eoi)}>
                          {getCategoryName(eoi)}
                        </span>
                      </td>
                      <td className={cn(ds.table.cellMuted, "tabular-nums")}>
                        {formatDate(getDateField(eoi))}
                      </td>
                      <td className={ds.table.cellRight}>{getManufacturingUnitsCount(eoi)}</td>
                      <td className={cn(ds.table.cell, "text-center")}>
                        <HubStatusPill status={statusLabel} />
                      </td>
                      <td className={cn(ds.table.cell, "text-right")}>
                        <div
                          className="flex justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className={motion.iconBtn}
                            title="View product"
                            aria-label="View product"
                            onClick={() => onView(eoi, urn.urn)}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filteredEois.length > 0 ? (
          <div
            className="flex flex-col gap-2 border-t border-border-subtle px-4 py-2 sm:flex-row sm:items-center sm:justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <p className={cn(ds.type.caption, "min-w-0")}>
              Showing {(safePage - 1) * EOI_PER_PAGE + 1} to{" "}
              {Math.min(safePage * EOI_PER_PAGE, filteredEois.length)} of {filteredEois.length}{" "}
              entries
              {q.trim() ? ` (${urn.eois.length} total under this URN)` : ""}
            </p>
            <div className="shrink-0 self-end sm:self-auto">
              <ListPagination
                currentPage={safePage}
                totalPages={eoiTotalPages}
                onPageChange={(page) => onEoiPageChange(urnKey, page)}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function VendorEoiHierarchy({
  urns,
  listLoading,
  expandedUrnKey,
  eoiSearch,
  eoiPages,
  onToggleUrn,
  onEoiSearchChange,
  onEoiPageChange,
  onView,
  getEOINumber,
  getCategoryName,
  formatDate,
  getDateField,
  getStatusInfo,
  getProductStatus,
  emptyMessage = "No records found matching your search.",
}: Props) {
  const router = useRouter();

  return (
    <div className="min-w-0">
      {listLoading ? (
        <p className={cn(ds.table.empty, "py-14")}>Loading EOI list...</p>
      ) : urns.length === 0 ? (
        <p className={cn(ds.table.empty, "py-14")}>{emptyMessage}</p>
      ) : (
        <div className={ds.table.scroll}>
          <table className={ds.table.table} style={{ minWidth: "900px" }}>
            <thead>
              <tr className={ds.table.headerRow}>
                {URN_TABLE_HEADERS.map((h) => (
                  <th
                    key={h.key}
                    className={
                      h.align === "right"
                        ? ds.table.headRight
                        : h.align === "center"
                          ? ds.table.headCenter
                          : ds.table.head
                    }
                  >
                    {h.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {urns.map((urn, uIdx) => {
                const urnKey = vendorUrnKey(urn.urn) || `urn-${uIdx}`;
                const urnOpen = expandedUrnKey === urnKey;
                const eoiCount = urn.totalEoi || urn.eois.length;
                const displayStatus = resolveUrnDisplayStatus(urn, getProductStatus);

                return (
                  <Fragment key={urnKey}>
                    <tr
                      className={cn(ds.table.rowInteractive, urnOpen && "bg-primary-soft/40")}
                    >
                      <td className={ds.table.cell}>
                        <button
                          type="button"
                          onClick={() => onToggleUrn(urn.urn)}
                          className="group flex w-full items-center gap-2.5 text-left transition-all duration-150"
                          aria-expanded={urnOpen}
                        >
                          {urnOpen ? (
                            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:translate-x-0.5" />
                          )}
                          <span className="font-mono text-sm font-semibold text-primary">{urn.urn}</span>
                        </button>
                      </td>
                      <td className={ds.table.cellRight}>
                        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-md border border-primary/30 bg-primary-soft/50 px-2 text-xs font-semibold tabular-nums text-primary">
                          {eoiCount}
                        </span>
                      </td>
                      <td className={cn(ds.table.cell, "text-center")}>
                        <HubStatusPill status={displayStatus} />
                      </td>
                      <td className={cn(ds.table.cellMuted, "tabular-nums")}>{urn.createdDate}</td>
                      <td className={cn(ds.table.cell, "text-right")}>
                        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className={motion.iconBtn}
                            title="Open URN"
                            aria-label="Open URN"
                            onClick={() =>
                              router.push(vendorRoute(`/urn-details/${encodeURIComponent(urn.urn)}`))
                            }
                          >
                            <Play className="h-4 w-4 fill-current" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {urnOpen ? (
                      <tr className="border-b border-border-subtle">
                        <td colSpan={5} className="p-0">
                          <EoiListPanel
                            urn={urn}
                            eoiSearch={eoiSearch}
                            eoiPages={eoiPages}
                            onEoiSearchChange={onEoiSearchChange}
                            onEoiPageChange={onEoiPageChange}
                            onView={onView}
                            getEOINumber={getEOINumber}
                            getCategoryName={getCategoryName}
                            formatDate={formatDate}
                            getDateField={getDateField}
                            getStatusInfo={getStatusInfo}
                            getProductStatus={getProductStatus}
                          />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
