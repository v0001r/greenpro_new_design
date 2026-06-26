"use client";

import { Fragment } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  MessageSquarePlus,
  Pencil,
  Play,
  Search,
} from "lucide-react";
import { StatusPill } from "@/components/portal-shell";
import { TableIconButton } from "@/components/ui/TableIconButton";
import { ListPagination } from "@/components/ui/ListPagination";
import { ProductNameDisplay } from "@/components/ui/ProductNameDisplay";
import { cn } from "@/lib/cn";
import { ds } from "@/lib/design-system/tokens";
import { motion } from "@/lib/motion";
import { vendorRoute } from "@/lib/publicPath";
import {
  tableIconDownloadClassName,
  tableIconEditClassName,
  tableIconNameChangeClassName,
  tableIconPlayClassName,
  tableIconViewClassName,
} from "@/lib/tableIconButtonStyles";
import { getManufacturingUnitsCount, vendorUrnKey } from "@/lib/vendorEoiHierarchyUtils";
import type {
  CertifiedHierarchyEoi,
  CertifiedHierarchyEoiStatus,
  CertifiedHierarchyUrn,
  CertifiedHierarchyUrnStatus,
} from "@/lib/vendorCertifiedProductsHierarchy";

const EOI_PER_PAGE = 5;

const TWO_LINE_CELL_TEXT_CLASS =
  "block min-w-0 overflow-hidden text-ellipsis whitespace-normal break-words leading-snug [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] [overflow-wrap:anywhere]";

const URN_TABLE_HEADERS = [
  { key: "urn", label: "URN", align: "left" as const },
  { key: "totalEoi", label: "Products", align: "right" as const },
  { key: "status", label: "Status", align: "center" as const },
  { key: "created", label: "Created", align: "left" as const },
  { key: "actions", label: "Actions", align: "right" as const },
];

const EOI_TABLE_HEADERS = [
  { key: "eoiNo", label: "EOI no.", align: "left" as const },
  { key: "product", label: "Product", align: "left" as const },
  { key: "category", label: "Category", align: "left" as const },
  { key: "date", label: "Date", align: "left" as const },
  { key: "units", label: "Units", align: "right" as const },
  { key: "status", label: "Status", align: "center" as const },
  { key: "actions", label: "Actions", align: "right" as const },
];

const certifiedUrnStatusVariant: Record<
  CertifiedHierarchyUrnStatus,
  "warning" | "success" | "default" | "destructive"
> = {
  Pending: "warning",
  Active: "success",
  Inactive: "default",
};

const certifiedEoiStatusVariant: Record<
  CertifiedHierarchyEoiStatus,
  "warning" | "success" | "default" | "destructive"
> = {
  Pending: "warning",
  Submitted: "success",
  Certified: "success",
  Rejected: "destructive",
  Expired: "default",
};

type StatusPillTone = "neutral" | "pending" | "success" | "info" | "destructive";

function statusPillTone(
  status: string,
  variantMap: Record<string, "warning" | "success" | "default" | "destructive">
): StatusPillTone {
  const variant = variantMap[status] ?? "default";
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

function HubStatusPill({
  status,
  variantMap,
}: {
  status: string;
  variantMap: Record<string, "warning" | "success" | "default" | "destructive">;
}) {
  return <StatusPill tone={statusPillTone(status, variantMap)}>{status}</StatusPill>;
}

function CertifiedEoiRowActions({
  readOnly,
  downloading,
  onView,
  onEdit,
  onNameChangeRequest,
  onDownload,
}: {
  readOnly: boolean;
  downloading?: boolean;
  onView: () => void;
  onEdit?: () => void;
  onNameChangeRequest?: () => void;
  onDownload?: () => void;
}) {
  if (readOnly) return null;

  return (
    <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
      <TableIconButton
        icon={Eye}
        label="View EOI"
        className={tableIconViewClassName}
        onClick={onView}
      />
      {onDownload ? (
        <TableIconButton
          icon={Download}
          label="Download certificate"
          className={tableIconDownloadClassName}
          onClick={onDownload}
          disabled={downloading}
        />
      ) : null}
      {onEdit ? (
        <TableIconButton
          icon={Pencil}
          label="Edit certified product"
          className={tableIconEditClassName}
          onClick={onEdit}
        />
      ) : null}
      {onNameChangeRequest ? (
        <TableIconButton
          icon={MessageSquarePlus}
          label="Request product name change"
          className={tableIconNameChangeClassName}
          onClick={onNameChangeRequest}
        />
      ) : null}
    </div>
  );
}

type EoiListPanelProps = {
  urn: CertifiedHierarchyUrn;
  manufacturerName: string;
  eoiSearch: Record<string, string>;
  eoiPages: Record<string, number>;
  readOnly: boolean;
  downloadingEoiId?: string | null;
  onEoiSearchChange: (urnKey: string, value: string) => void;
  onEoiPageChange: (urnKey: string, page: number) => void;
  onView?: (eoi: CertifiedHierarchyEoi, urn: string, manufacturerName: string) => void;
  onEdit?: (eoi: CertifiedHierarchyEoi, urn: string, manufacturerName: string) => void;
  onRequestNameChange?: (eoi: CertifiedHierarchyEoi, urn: string, manufacturerName: string) => void;
  onDownloadEoi?: (eoi: CertifiedHierarchyEoi, urn: string) => void;
  onViewEoiRow?: (eoi: CertifiedHierarchyEoi, urn: string, eois: CertifiedHierarchyEoi[]) => void;
};

function EoiListPanel({
  urn,
  manufacturerName,
  eoiSearch,
  eoiPages,
  readOnly,
  downloadingEoiId,
  onEoiSearchChange,
  onEoiPageChange,
  onView,
  onEdit,
  onRequestNameChange,
  onDownloadEoi,
  onViewEoiRow,
}: EoiListPanelProps) {
  const urnKey = vendorUrnKey(urn.urn);
  const q = (eoiSearch[urnKey] || "").toLowerCase();
  const filteredEois = q
    ? urn.eois.filter(
        (e) =>
          e.eoiNumber.toLowerCase().includes(q) ||
          e.clientName.toLowerCase().includes(q) ||
          e.productName.toLowerCase().includes(q) ||
          (e.category || "").toLowerCase().includes(q) ||
          (e.sector || "").toLowerCase().includes(q)
      )
    : urn.eois;
  const eoiPage = eoiPages[urnKey] || 1;
  const eoiTotalPages = Math.max(1, Math.ceil(filteredEois.length / EOI_PER_PAGE));
  const safePage = Math.min(eoiPage, eoiTotalPages);
  const paginatedEois = filteredEois.slice((safePage - 1) * EOI_PER_PAGE, safePage * EOI_PER_PAGE);
  const eoiHeaders = readOnly ? EOI_TABLE_HEADERS.filter((h) => h.key !== "actions") : EOI_TABLE_HEADERS;
  const colSpan = eoiHeaders.length;

  return (
    <div className={cn("border-l-[3px] border-primary px-4 py-4", motion.expandPanel)}>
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
            readOnly={readOnly}
            disabled={readOnly}
            aria-label="Search EOIs"
            className={cn(motion.input, "pl-9")}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{filteredEois.length}</span> EOI
          {filteredEois.length === 1 ? "" : "s"} under this URN
        </p>
      </div>

      <div className="w-full min-w-0 rounded-lg border border-border-subtle bg-surface">
        <div className={ds.table.scroll}>
          <table className={ds.table.table} style={{ minWidth: "760px" }}>
            <thead>
              <tr className={ds.table.headerRow}>
                {eoiHeaders.map((h) => (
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
                  <td colSpan={colSpan} className={ds.table.empty}>
                    No EOIs found.
                  </td>
                </tr>
              ) : (
                paginatedEois.map((eoi, eIdx) => (
                  <tr
                    key={`eoi-${urnKey}-${eIdx}-${eoi.id || eoi.eoiNumber}`}
                    className={cn(
                      motion.tableRow,
                      readOnly && onViewEoiRow && "cursor-pointer hover:bg-primary-soft/30"
                    )}
                    onClick={
                      readOnly && onViewEoiRow
                        ? () => onViewEoiRow(eoi, urn.urn, urn.eois)
                        : undefined
                    }
                  >
                    <td className={cn(ds.table.cell, "font-mono font-medium")}>{eoi.eoiNumber}</td>
                    <td className={cn(ds.table.cell, "max-w-md font-medium")}>
                      <ProductNameDisplay name={eoi.productName || "—"} />
                    </td>
                    <td className={ds.table.cellMuted}>
                      <span className={TWO_LINE_CELL_TEXT_CLASS} title={eoi.category || "—"}>
                        {eoi.category || "—"}
                      </span>
                    </td>
                    <td className={cn(ds.table.cellMuted, "tabular-nums whitespace-nowrap")}>
                      {eoi.date}
                    </td>
                    <td className={ds.table.cellRight}>{getManufacturingUnitsCount(eoi.raw)}</td>
                    <td className={cn(ds.table.cell, "text-center")}>
                      <HubStatusPill status={eoi.status} variantMap={certifiedEoiStatusVariant} />
                    </td>
                    {!readOnly ? (
                      <td className={cn(ds.table.cell, "text-right")}>
                        <CertifiedEoiRowActions
                          readOnly={readOnly}
                          downloading={downloadingEoiId === eoi.id}
                          onView={() => onView?.(eoi, urn.urn, manufacturerName)}
                          onEdit={onEdit ? () => onEdit(eoi, urn.urn, manufacturerName) : undefined}
                          onNameChangeRequest={
                            onRequestNameChange
                              ? () => onRequestNameChange(eoi, urn.urn, manufacturerName)
                              : undefined
                          }
                          onDownload={onDownloadEoi ? () => onDownloadEoi(eoi, urn.urn) : undefined}
                        />
                      </td>
                    ) : null}
                  </tr>
                ))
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
              {Math.min(safePage * EOI_PER_PAGE, filteredEois.length)} of {filteredEois.length} entries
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

export type VendorCertifiedProductsHierarchyProps = {
  urns: CertifiedHierarchyUrn[];
  listLoading: boolean;
  listError: string | null;
  expandedUrnKey: string | null;
  eoiSearch: Record<string, string>;
  eoiPages: Record<string, number>;
  readOnly?: boolean;
  emptyMessage?: string;
  manufacturerName?: string;
  downloadingEoiId?: string | null;
  onToggleUrn: (urn: string) => void;
  onEoiSearchChange: (urnKey: string, value: string) => void;
  onEoiPageChange: (urnKey: string, page: number) => void;
  onNavigateUrnDetails: (urn: string) => void;
  onViewEoi?: (eoi: CertifiedHierarchyEoi, urn: string, manufacturerName: string) => void;
  onEditEoi?: (eoi: CertifiedHierarchyEoi, urn: string, manufacturerName: string) => void;
  onRequestNameChangeEoi?: (
    eoi: CertifiedHierarchyEoi,
    urn: string,
    manufacturerName: string
  ) => void;
  onDownloadEoi?: (eoi: CertifiedHierarchyEoi, urn: string) => void;
  onViewEoiRow?: (eoi: CertifiedHierarchyEoi, urn: string, eois: CertifiedHierarchyEoi[]) => void;
};

export default function VendorCertifiedProductsHierarchy({
  urns,
  listLoading,
  listError,
  expandedUrnKey,
  eoiSearch,
  eoiPages,
  readOnly = true,
  manufacturerName = "",
  downloadingEoiId = null,
  onToggleUrn,
  onEoiSearchChange,
  onEoiPageChange,
  onNavigateUrnDetails,
  onViewEoi,
  onEditEoi,
  onRequestNameChangeEoi,
  onDownloadEoi,
  onViewEoiRow,
  emptyMessage = "No certified products found matching your criteria.",
}: VendorCertifiedProductsHierarchyProps) {
  const router = useRouter();
  const urnHeaders = readOnly ? URN_TABLE_HEADERS.filter((h) => h.key !== "actions") : URN_TABLE_HEADERS;

  return (
    <div className="min-w-0">
      {listLoading ? (
        <p className={cn(ds.table.empty, "py-14")}>Loading certified products...</p>
      ) : listError ? (
        <p className={cn(ds.table.empty, "py-14 text-destructive")}>{listError}</p>
      ) : urns.length === 0 ? (
        <p className={cn(ds.table.empty, "py-14")}>{emptyMessage}</p>
      ) : (
        <div className={ds.table.scroll}>
          <table className={ds.table.table} style={{ minWidth: "900px" }}>
            <thead>
              <tr className={ds.table.headerRow}>
                {urnHeaders.map((h) => (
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

                return (
                  <Fragment key={urnKey}>
                    <tr className={cn(ds.table.rowInteractive, urnOpen && "bg-primary-soft/40")}>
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
                        <HubStatusPill status={urn.status} variantMap={certifiedUrnStatusVariant} />
                      </td>
                      <td className={cn(ds.table.cellMuted, "tabular-nums whitespace-nowrap")}>
                        {urn.createdDate}
                      </td>
                      {!readOnly ? (
                        <td className={cn(ds.table.cell, "text-right")}>
                          <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
                            <TableIconButton
                              icon={Play}
                              label="Open URN"
                              className={tableIconPlayClassName}
                              onClick={() =>
                                onNavigateUrnDetails
                                  ? onNavigateUrnDetails(urn.urn)
                                  : router.push(
                                      vendorRoute(`/urn-details/${encodeURIComponent(urn.urn)}`)
                                    )
                              }
                            />
                          </div>
                        </td>
                      ) : null}
                    </tr>
                    {urnOpen ? (
                      <tr className="border-b border-border-subtle">
                        <td colSpan={urnHeaders.length} className="p-0">
                          <EoiListPanel
                            urn={urn}
                            manufacturerName={manufacturerName}
                            eoiSearch={eoiSearch}
                            eoiPages={eoiPages}
                            readOnly={readOnly}
                            downloadingEoiId={downloadingEoiId}
                            onEoiSearchChange={onEoiSearchChange}
                            onEoiPageChange={onEoiPageChange}
                            onView={onViewEoi}
                            onEdit={onEditEoi}
                            onRequestNameChange={onRequestNameChangeEoi}
                            onDownloadEoi={onDownloadEoi}
                            onViewEoiRow={onViewEoiRow}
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
