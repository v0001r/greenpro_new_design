"use client";

import { Fragment } from "react";
import { ChevronRight, Eye, FileText, FileUp, Pencil, Play, Search, Trash2 } from "lucide-react";
import { TableIconButton } from "@/components/admin/TableIconButton";
import { ListPagination } from "@/components/ui/ListPagination";
import { StatusBadge } from "@/components/ui/status-badge";
import { Switch } from "@/components/ui/Switch";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/cn";
import { portalIos } from "@/lib/portalUiClasses";
import {
  type UncertifiedEoi,
  type UncertifiedManufacturer,
  type UncertifiedUrn,
  type UncertifiedUrnStatus,
  type UncertifiedEoiStatus,
  urnExpandKey,
} from "@/lib/adminProductsList";
import { readExpiredReactivateProductId } from "@/lib/products/expiredReactivate.service";

const EOI_PER_PAGE = 5;

const urnStatusVariant: Record<string, "warning" | "success" | "default" | "destructive" | "info"> = {
  Pending: "warning",
  Submitted: "success",
  Active: "success",
  Certified: "success",
  Inactive: "default",
  Rejected: "destructive",
  Expired: "default",
  "Renewal Payment Pending": "warning",
  "Renewal Payment Submitted": "warning",
  "Renewal Payment Approved": "info",
  "Check Process Forms": "warning",
  "Vendor Response Pending": "info",
  "Final Verification Pending": "warning",
  "Verification Completed": "success",
  Unknown: "default",
};

const eoiStatusVariant: Record<string, "warning" | "success" | "destructive" | "default"> = {
  Pending: "warning",
  Submitted: "success",
  Approved: "success",
  Certified: "success",
  Rejected: "destructive",
  Expired: "default",
};

const statusVariant: Record<string, "warning" | "success" | "default" | "destructive" | "info"> = {
  ...urnStatusVariant,
  ...eoiStatusVariant,
};

export type ExpiredReactivateControls = {
  enabled: boolean;
  canToggle: boolean;
  busyKey: string | null;
  onToggleUrn: (urn: string) => void;
  onToggleProduct: (urn: string, eoi: UncertifiedEoi) => void;
};

export type RejectedRestoreControls = {
  enabled: boolean;
  canToggle: boolean;
  busyKey: string | null;
  onToggleUrn: (urn: string) => void;
  onToggleProduct: (urn: string, eoi: UncertifiedEoi) => void;
};

export type CertifiedRejectControls = {
  enabled: boolean;
  canToggle: boolean;
  busyKey: string | null;
  onToggleUrn: (urn: string) => void;
  onToggleProduct: (urn: string, eoi: UncertifiedEoi) => void;
};

function expiredUrnBusyKey(urn: string): string {
  return `urn:${urn.trim()}`;
}

function expiredEoiBusyKey(eoi: UncertifiedEoi): string {
  return `eoi:${eoi.productMongoId || eoi.id}`;
}

function rejectedUrnBusyKey(urn: string): string {
  return `urn:${urn.trim()}`;
}

function rejectedEoiBusyKey(eoi: UncertifiedEoi): string {
  return `eoi:${eoi.productApiId || eoi.productMongoId || eoi.id}`;
}

function certifiedUrnBusyKey(urn: string): string {
  return `urn:${urn.trim()}`;
}

function certifiedEoiBusyKey(eoi: UncertifiedEoi): string {
  return `eoi:${eoi.productApiId || eoi.productMongoId || eoi.id}`;
}

/** Hide listing Actions column for read-only/reference tabs (expired, rejected). */
export function shouldShowProductListActionsColumn(opts: {
  expiredReactivate?: { enabled: boolean };
  rejectedRestore?: { enabled: boolean };
}): boolean {
  return !opts.expiredReactivate?.enabled && !opts.rejectedRestore?.enabled;
}

const EOI_TABLE_BASE_HEADERS = [
  "EOI Number",
  "Client Name",
  "Product / Category",
  "Sector",
  "Date",
  "Status",
] as const;

function ExpiredReactivateSwitch({
  checked,
  disabled,
  busy,
  label,
  onActivate,
}: {
  checked: boolean;
  disabled?: boolean;
  busy?: boolean;
  label: string;
  onActivate: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-1">
      <Tooltip content={label} side="bottom">
        <Switch
          size="sm"
          checked={checked}
          disabled={disabled || busy || checked}
          aria-label={label}
          onClick={(e) => {
            e.stopPropagation();
            if (checked || disabled || busy) return;
            onActivate();
          }}
        />
      </Tooltip>
      <span className="text-[11px] text-[#8E8E93] dark:text-gray-400">
        {checked ? "Certified" : "Expired"}
      </span>
    </div>
  );
}

function RejectedRestoreSwitch({
  disabled,
  busy,
  label,
  onActivate,
}: {
  disabled?: boolean;
  busy?: boolean;
  label: string;
  onActivate: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-1">
      <Tooltip content={label} side="bottom">
        <Switch
          size="sm"
          checked={false}
          disabled={disabled || busy}
          aria-label={label}
          onClick={(e) => {
            e.stopPropagation();
            if (disabled || busy) return;
            onActivate();
          }}
        />
      </Tooltip>
      <span className="text-[11px] text-gray-500 dark:text-gray-400">Rejected</span>
    </div>
  );
}

function CertifiedRejectSwitch({
  disabled,
  busy,
  label,
  onReject,
}: {
  disabled?: boolean;
  busy?: boolean;
  label: string;
  onReject: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-1">
      <Tooltip content={label} side="bottom">
        <Switch
          size="sm"
          checked
          disabled={disabled || busy}
          aria-label={label}
          onClick={(e) => {
            e.stopPropagation();
            if (disabled || busy) return;
            onReject();
          }}
        />
      </Tooltip>
      <span className="text-[11px] text-gray-500 dark:text-gray-400">Certified</span>
    </div>
  );
}

function StatusPill({ status }: { status: UncertifiedUrnStatus | UncertifiedEoiStatus }) {
  return (
    <StatusBadge variant={statusVariant[status] ?? "default"} dot={false}>
      {status}
    </StatusBadge>
  );
}

function EoiRowActions({
  onView,
  onEdit,
  onDelete,
  onPassport,
  eoiActions = "viewOnly",
}: {
  onView: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onPassport?: () => void;
  eoiActions?: "full" | "editOnly" | "viewOnly";
}) {
  const showEdit = eoiActions === "full" || eoiActions === "editOnly";
  const showDelete = eoiActions === "full";
  const showPassport = eoiActions === "editOnly" && Boolean(onPassport);

  return (
    <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <TableIconButton
        icon={Eye}
        label="View product"
        className="bg-[#E5E5EA]/80 text-[#007AFF] hover:bg-[#D1D1D6] dark:bg-gray-800 dark:text-blue-400 dark:hover:bg-gray-700"
        onClick={onView}
      />
      {showEdit ? (
        <TableIconButton
          icon={Pencil}
          label="Edit product"
          className="bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7] dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
          onClick={onEdit}
        />
      ) : null}
      {showPassport ? (
        <TableIconButton
          icon={FileUp}
          label="Passport upload"
          className="bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7] dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
          onClick={onPassport}
        />
      ) : null}
      {showDelete ? (
        <TableIconButton
          icon={Trash2}
          label="Delete product"
          className="bg-[#FFEBEE] text-[#FF3B30] hover:bg-[#FFCDD2] dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/60"
          onClick={onDelete}
        />
      ) : null}
    </div>
  );
}

type EoiPanelProps = {
  urn: UncertifiedUrn;
  manufacturerId: string;
  manufacturerName: string;
  eoiSearch: Record<string, string>;
  eoiPages: Record<string, number>;
  eoiActions: "full" | "editOnly" | "viewOnly";
  expiredReactivate?: ExpiredReactivateControls;
  rejectedRestore?: RejectedRestoreControls;
  certifiedReject?: CertifiedRejectControls;
  onEoiSearchChange: (urnKey: string, value: string) => void;
  onEoiPageChange: (urnKey: string, page: number) => void;
  onView: (eoi: UncertifiedEoi, urn: string, manufacturerName: string) => void;
  onEdit?: (eoi: UncertifiedEoi, urn: string) => void;
  onDelete?: (eoi: UncertifiedEoi, urn: string) => void;
  onPassport?: (eoi: UncertifiedEoi, urn: string) => void;
};

const TABLE_HEADER_CLASS =
  "px-3 py-2 text-[12px] font-medium text-[#6B7280] dark:text-gray-400";

const TWO_LINE_CELL_TEXT_CLASS =
  "block min-w-0 overflow-hidden text-ellipsis whitespace-normal break-words leading-snug [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] [overflow-wrap:anywhere]";

const EOI_TABLE_HEADERS = [
  { key: "eoi", label: "EOI Number", align: "left" as const, className: "w-[120px]" },
  { key: "client", label: "Client Name", align: "left" as const, className: "min-w-0 w-[18%]" },
  { key: "product", label: "Product / Category", align: "left" as const, className: "min-w-0 w-[28%]" },
  { key: "sector", label: "Sector", align: "left" as const, className: "min-w-0 w-[14%]" },
  { key: "date", label: "Date", align: "left" as const, className: "w-[100px]" },
  { key: "status", label: "Status", align: "left" as const, className: "w-[100px]" },
  { key: "actions", label: "Actions", align: "right" as const, className: "w-[120px]" },
];

const URN_TABLE_HEADERS = [
  { key: "urn", label: "Urn", align: "left" as const },
  { key: "totalEoi", label: "Total Eoi", align: "center" as const },
  { key: "status", label: "Status", align: "left" as const },
  { key: "created", label: "Created", align: "left" as const },
  { key: "actions", label: "Actions", align: "center" as const },
];

type UrnListPanelProps = {
  urns: UncertifiedUrn[];
  manufacturerId: string;
  manufacturerName: string;
  expandedUrnKey: string | null;
  eoiSearch: Record<string, string>;
  eoiPages: Record<string, number>;
  eoiActions: "full" | "editOnly" | "viewOnly";
  expiredReactivate?: ExpiredReactivateControls;
  rejectedRestore?: RejectedRestoreControls;
  certifiedReject?: CertifiedRejectControls;
  onToggleUrn: (manufacturerId: string, urn: string) => void;
  onEoiSearchChange: (urnKey: string, value: string) => void;
  onEoiPageChange: (urnKey: string, page: number) => void;
  onNavigateUrnDetails: (urn: string) => void;
  urnNavigateActionLabel?: string;
  onView: (eoi: UncertifiedEoi, urn: string, manufacturerName: string) => void;
  onEdit?: (eoi: UncertifiedEoi, urn: string) => void;
  onDelete?: (eoi: UncertifiedEoi, urn: string) => void;
  onPassport?: (eoi: UncertifiedEoi, urn: string) => void;
};

function UrnListPanel({
  urns,
  manufacturerId,
  manufacturerName,
  expandedUrnKey,
  eoiSearch,
  eoiPages,
  eoiActions,
  onToggleUrn,
  onEoiSearchChange,
  onEoiPageChange,
  onNavigateUrnDetails,
  urnNavigateActionLabel = "Go to URN Details",
  onView,
  onEdit,
  onDelete,
  onPassport,
  expiredReactivate,
  rejectedRestore,
  certifiedReject,
}: UrnListPanelProps) {
  const showUrnNavigateAction = shouldShowProductListActionsColumn({
    expiredReactivate,
    rejectedRestore,
  });
  const urnTableHeaders = showUrnNavigateAction
    ? URN_TABLE_HEADERS
    : URN_TABLE_HEADERS.filter((h) => h.key !== "actions");
  const urnRowColSpan = showUrnNavigateAction ? 6 : 5;

  if (urns.length === 0) {
    return (
      <p className={cn("px-4 py-8 text-center", portalIos.footnote)}>No URNs for this manufacturer.</p>
    );
  }

  return (
    <div className="border-t border-black/[0.06] bg-[#F2F2F7]/60 px-3 py-3 dark:border-gray-800 dark:bg-gray-950/20">
      <div className="overflow-x-auto rounded-[12px] bg-white ring-1 ring-black/[0.04] dark:bg-gray-900 dark:ring-gray-800">
        <table className="portal-table w-full min-w-[640px] border-collapse">
          <thead>
            <tr className="bg-gray-50/80 dark:bg-gray-950/40">
              <th className="w-8 p-2" />
              {urnTableHeaders.map((h) => (
                <th
                  key={h.key}
                  className={cn(TABLE_HEADER_CLASS, h.align === "center" ? "text-center" : "text-left")}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {urns.map((urn, uIdx) => {
              const urnKey = urnExpandKey(manufacturerId, urn.urn) || `urn-${manufacturerId}-${uIdx}`;
              const urnOpen = expandedUrnKey === urnKey;
              const eoiCount = urn.totalEoi || urn.eois.length;

              return (
                <Fragment key={urnKey}>
                  <tr
                    className={cn(
                      "portal-table-row cursor-pointer border-b border-black/[0.04] dark:border-gray-800",
                      urnOpen && "bg-[#F0FDF4]/50 dark:bg-emerald-950/20"
                    )}
                    onClick={() => onToggleUrn(manufacturerId, urn.urn)}
                  >
                    <td className="px-2 py-2.5 text-center">
                      <span
                        className={cn(
                          "inline-flex text-[#15803D] transition-transform duration-200",
                          urnOpen && "rotate-90"
                        )}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono text-[13px] font-normal text-[#15803D]">{urn.urn}</span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="inline-flex min-w-[1.5rem] items-center justify-center rounded-md bg-[#E8F5E9] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-400">
                        {eoiCount}
                      </span>
                    </td>
                    <td className="p-2" onClick={(e) => e.stopPropagation()}>
                      {rejectedRestore?.enabled ? (
                        <RejectedRestoreSwitch
                          disabled={!rejectedRestore.canToggle}
                          busy={rejectedRestore.busyKey === rejectedUrnBusyKey(urn.urn)}
                          label={`Restore all rejected products under ${urn.urn}`}
                          onActivate={() => rejectedRestore.onToggleUrn(urn.urn)}
                        />
                      ) : expiredReactivate?.enabled ? (
                        <ExpiredReactivateSwitch
                          checked={false}
                          disabled={!expiredReactivate.canToggle}
                          busy={expiredReactivate.busyKey === expiredUrnBusyKey(urn.urn)}
                          label={`Move all products under ${urn.urn} to Certified`}
                          onActivate={() => expiredReactivate.onToggleUrn(urn.urn)}
                        />
                      ) : certifiedReject?.enabled ? (
                        <CertifiedRejectSwitch
                          disabled={!certifiedReject.canToggle}
                          busy={certifiedReject.busyKey === certifiedUrnBusyKey(urn.urn)}
                          label={`Move all products under ${urn.urn} to Rejected`}
                          onReject={() => certifiedReject.onToggleUrn(urn.urn)}
                        />
                      ) : (
                        <StatusPill status={urn.status} />
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-[13px] font-normal text-[#8E8E93] dark:text-gray-400">
                      {urn.createdDate}
                    </td>
                    {showUrnNavigateAction ? (
                      <td className="p-2 pr-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <TableIconButton
                          icon={Play}
                          label={urnNavigateActionLabel}
                          className="bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7] dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/60 [&_svg]:fill-current [&_svg]:stroke-none"
                          onClick={() => onNavigateUrnDetails(urn.urn)}
                        />
                      </td>
                    ) : null}
                  </tr>
                  {urnOpen ? (
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      <td colSpan={urnRowColSpan} className="bg-white p-0 pb-2 pl-8 pr-2 dark:bg-gray-900">
                        <EoiListPanel
                          urn={urn}
                          manufacturerId={manufacturerId}
                          manufacturerName={manufacturerName}
                          eoiSearch={eoiSearch}
                          eoiPages={eoiPages}
                          eoiActions={eoiActions}
                          expiredReactivate={expiredReactivate}
                          rejectedRestore={rejectedRestore}
                          certifiedReject={certifiedReject}
                          onEoiSearchChange={onEoiSearchChange}
                          onEoiPageChange={onEoiPageChange}
                          onView={onView}
                          onEdit={onEdit}
                          onDelete={onDelete}
                          onPassport={onPassport}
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
    </div>
  );
}

export { AdminProductsHierarchy as UnCertifiedProductsHierarchy };

function EoiListPanel({
  urn,
  manufacturerId,
  manufacturerName,
  eoiSearch,
  eoiPages,
  eoiActions,
  onEoiSearchChange,
  onEoiPageChange,
  onView,
  onEdit,
  onDelete,
  onPassport,
  expiredReactivate,
  rejectedRestore,
  certifiedReject,
}: EoiPanelProps) {
  const urnKey = urnExpandKey(manufacturerId, urn.urn);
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
  const showEoiActionsColumn = shouldShowProductListActionsColumn({
    expiredReactivate,
    rejectedRestore,
  });
  const eoiTableHeaders = showEoiActionsColumn
    ? [...EOI_TABLE_BASE_HEADERS, "Actions"]
    : [...EOI_TABLE_BASE_HEADERS];
  const eoiTableColSpan = eoiTableHeaders.length;

  return (
    <div className="mx-2 mb-2 mt-1 rounded-[12px] bg-[#F2F2F7] ring-1 ring-black/[0.04] dark:bg-gray-950/40 dark:ring-gray-800">
      <div className="flex flex-col gap-2 border-b border-black/[0.05] bg-white/80 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-gray-900/80">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-[#15803D]" />
          <span className="text-[13px] font-normal text-[#374151] dark:text-gray-200">
            {filteredEois.length} EOI{filteredEois.length === 1 ? "" : "s"} under this URN
          </span>
        </div>
        <div className="relative max-w-xs flex-1 sm:max-w-[220px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8E93]" />
          <input
            value={eoiSearch[urnKey] || ""}
            onChange={(e) => onEoiSearchChange(urnKey, e.target.value)}
            placeholder="Search EOIs..."
            className="h-8 w-full rounded-lg border border-black/[0.08] bg-white pl-8 pr-2 text-[13px] outline-none focus:border-[#15803D] dark:border-gray-700 dark:bg-gray-950"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] table-fixed">
          <thead>
            <tr className="bg-gray-50/80 dark:bg-gray-950/40">
              {EOI_TABLE_HEADERS.map((h) => (
                <th
                  key={h.key}
                  className={cn(
                    "whitespace-nowrap p-2 text-[13px] font-semibold text-gray-500 dark:text-gray-400",
                    h.align === "right" ? "pr-3 text-right" : "text-left",
                    h.className
                  )}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedEois.map((eoi, eIdx) => {
              const clientLabel = (eoi.clientName || "").trim() || "—";
              const productLabel = (eoi.productName || "").trim() || "—";
              const categoryLabel = (eoi.category || "").trim() || "—";

              return (
                <tr
                  key={`eoi-${urnKey}-${eIdx}-${eoi.id || eoi.eoiNumber}`}
                  className="border-b border-gray-100 hover:bg-[#28a745]/5 dark:border-gray-800 dark:hover:bg-emerald-900/10"
                >
                  <td className="whitespace-nowrap p-2 font-mono text-[14px] font-medium text-gray-800 dark:text-gray-100">
                    {eoi.eoiNumber}
                  </td>
                  <td className="min-w-0 p-2 text-[14px] text-gray-800 dark:text-gray-100">
                    <span className={TWO_LINE_CELL_TEXT_CLASS} title={clientLabel}>
                      {clientLabel}
                    </span>
                  </td>
                  <td className="min-w-0 p-2">
                    <span
                      className={cn(TWO_LINE_CELL_TEXT_CLASS, "text-[14px] font-medium text-gray-800 dark:text-gray-100")}
                      title={productLabel}
                    >
                      {productLabel}
                    </span>
                    <span
                      className={cn(TWO_LINE_CELL_TEXT_CLASS, "text-[13px] text-gray-500 dark:text-gray-400")}
                      title={categoryLabel}
                    >
                      {categoryLabel}
                    </span>
                  </td>
                  <td className="min-w-0 p-2 text-[14px] text-gray-800 dark:text-gray-100">
                    <span className={TWO_LINE_CELL_TEXT_CLASS} title={(eoi.sector || "").trim() || "—"}>
                      {(eoi.sector || "").trim() ? eoi.sector : "—"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap p-2 text-[14px] text-gray-500">{eoi.date}</td>
                  <td className="p-2">
                    {rejectedRestore?.enabled ? (
                      <RejectedRestoreSwitch
                        disabled={
                          !rejectedRestore.canToggle ||
                          !(eoi.productApiId || eoi.productMongoId).trim()
                        }
                        busy={rejectedRestore.busyKey === rejectedEoiBusyKey(eoi)}
                        label={`Restore ${eoi.eoiNumber}`}
                        onActivate={() => rejectedRestore.onToggleProduct(urn.urn, eoi)}
                      />
                    ) : expiredReactivate?.enabled ? (
                      <ExpiredReactivateSwitch
                        checked={false}
                        disabled={!expiredReactivate.canToggle || !readExpiredReactivateProductId(eoi)}
                        busy={expiredReactivate.busyKey === expiredEoiBusyKey(eoi)}
                        label={`Move ${eoi.eoiNumber} to Certified`}
                        onActivate={() => expiredReactivate.onToggleProduct(urn.urn, eoi)}
                      />
                    ) : certifiedReject?.enabled ? (
                      <CertifiedRejectSwitch
                        disabled={
                          !certifiedReject.canToggle ||
                          !(eoi.productApiId || eoi.productMongoId).trim()
                        }
                        busy={certifiedReject.busyKey === certifiedEoiBusyKey(eoi)}
                        label={`Move ${eoi.eoiNumber} to Rejected`}
                        onReject={() => certifiedReject.onToggleProduct(urn.urn, eoi)}
                      />
                    ) : (
                      <StatusPill status={eoi.status} />
                    )}
                  </td>
                  <td className="p-2 pr-3 text-right">
                    <EoiRowActions
                      eoiActions={eoiActions}
                      onView={() => onView(eoi, urn.urn, manufacturerName)}
                      onEdit={onEdit ? () => onEdit(eoi, urn.urn) : undefined}
                      onDelete={onDelete ? () => onDelete(eoi, urn.urn) : undefined}
                      onPassport={onPassport ? () => onPassport(eoi, urn.urn) : undefined}
                    />
                  </td>
                </tr>
              );
            })}
            {paginatedEois.length === 0 ? (
            <tr>
              <td colSpan={eoiTableColSpan} className="p-5 text-center text-[14px] text-gray-500">
                No EOIs found.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      </div>

      {filteredEois.length > 0 ? (
        <div
          className="flex flex-col gap-2 border-t border-black/[0.06] bg-white/80 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-gray-900/80"
          onClick={(e) => e.stopPropagation()}
        >
          <p className={cn(portalIos.footnote, "min-w-0")}>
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
  );
}

export type AdminProductsHierarchyProps = {
  manufacturers: UncertifiedManufacturer[];
  listLoading: boolean;
  listError: string | null;
  expandedManufacturerId: string | null;
  expandedUrnKey: string | null;
  eoiSearch: Record<string, string>;
  eoiPages: Record<string, number>;
  eoiActions?: "full" | "editOnly" | "viewOnly";
  emptyMessage?: string;
  onToggleManufacturer: (manufacturerId: string) => void;
  onToggleUrn: (manufacturerId: string, urn: string) => void;
  onEoiSearchChange: (urnKey: string, value: string) => void;
  onEoiPageChange: (urnKey: string, page: number) => void;
  onNavigateUrnDetails: (urn: string) => void;
  urnNavigateActionLabel?: string;
  onViewEoi: (eoi: UncertifiedEoi, urn: string, manufacturerName: string) => void;
  onEditEoi?: (eoi: UncertifiedEoi, urn: string) => void;
  onDeleteEoi?: (eoi: UncertifiedEoi, urn: string) => void;
  onPassportEoi?: (eoi: UncertifiedEoi, urn: string) => void;
  expiredReactivate?: ExpiredReactivateControls;
  rejectedRestore?: RejectedRestoreControls;
  certifiedReject?: CertifiedRejectControls;
};

/** @deprecated Use AdminProductsHierarchyProps */
export type UnCertifiedProductsHierarchyProps = AdminProductsHierarchyProps;

export default function AdminProductsHierarchy({
  manufacturers,
  listLoading,
  listError,
  expandedManufacturerId,
  expandedUrnKey,
  eoiSearch,
  eoiPages,
  onToggleManufacturer,
  onToggleUrn,
  onEoiSearchChange,
  onEoiPageChange,
  onNavigateUrnDetails,
  urnNavigateActionLabel,
  onViewEoi,
  onEditEoi,
  onDeleteEoi,
  onPassportEoi,
  expiredReactivate,
  rejectedRestore,
  certifiedReject,
  eoiActions = "full",
  emptyMessage = "No manufacturers found matching your criteria.",
}: AdminProductsHierarchyProps) {
  return (
    <div className="min-w-0">
      {listLoading ? (
        <p className={cn("px-5 py-14 text-center", portalIos.footnote)}>Loading products...</p>
      ) : listError ? (
        <p className="px-5 py-10 text-center text-sm text-red-600 dark:text-red-400">{listError}</p>
      ) : manufacturers.length === 0 ? (
        <p className={cn("px-5 py-14 text-center", portalIos.footnote)}>{emptyMessage}</p>
      ) : (
        <div className="space-y-2 px-4 pb-4 pt-1">
          {manufacturers.map((mfr, mIdx) => {
            const mfrRowKey = `mfr-${mIdx}-${mfr.id || mfr.name}`;
            const mfrOpen = expandedManufacturerId === mfr.id;

            return (
              <div
                key={mfrRowKey}
                className="overflow-hidden rounded-[12px] bg-white ring-1 ring-black/[0.04] dark:bg-gray-900 dark:ring-gray-800"
              >
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150",
                    mfrOpen ? "bg-black/[0.02] dark:bg-gray-800/50" : "hover:bg-black/[0.02] dark:hover:bg-gray-800/30"
                  )}
                  onClick={() => onToggleManufacturer(mfr.id)}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#E5E5EA] text-[#8E8E93] transition-transform duration-200 dark:bg-gray-800",
                        mfrOpen && "rotate-90"
                      )}
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 whitespace-normal break-words text-[14px] font-medium text-[#1C1C1E] [overflow-wrap:anywhere] dark:text-gray-100">
                      {mfr.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-[12px] font-normal text-[#8E8E93] dark:text-gray-400">
                    <span>
                      URNs{" "}
                      <span className="font-medium text-[#374151] dark:text-gray-200">{mfr.totalUrns}</span>
                    </span>
                    <span className="rounded-md bg-[#E8F5E9] px-2 py-0.5 text-[11px] font-semibold text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-400">
                      {mfr.totalEois} EOIs
                    </span>
                  </div>
                </button>

                {mfrOpen ? (
                  <UrnListPanel
                    urns={mfr.urns}
                    manufacturerId={mfr.id}
                    manufacturerName={mfr.name}
                    expandedUrnKey={expandedUrnKey}
                    eoiSearch={eoiSearch}
                    eoiPages={eoiPages}
                    eoiActions={eoiActions}
                    onToggleUrn={onToggleUrn}
                    onEoiSearchChange={onEoiSearchChange}
                    onEoiPageChange={onEoiPageChange}
                    onNavigateUrnDetails={onNavigateUrnDetails}
                    urnNavigateActionLabel={urnNavigateActionLabel}
                    onView={onViewEoi}
                    onEdit={onEditEoi}
                    onDelete={onDeleteEoi}
                    onPassport={onPassportEoi}
                    expiredReactivate={expiredReactivate}
                    rejectedRestore={rejectedRestore}
                    certifiedReject={certifiedReject}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
